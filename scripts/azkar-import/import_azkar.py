#!/usr/bin/env python3
"""Turn the curated Azkar/Duas workbook into the app's TypeScript data files.

Usage:
    python3 scripts/azkar-import/import_azkar.py \
        scripts/azkar-import/Suhba_Azkar_Duas_Alltag_bereinigt.xlsx \
        frontend/suhba/src/data

The workbook is the source of truth: every text, source reference and grading in
the generated files comes from it, so re-running this after an edit is the way to
change the content. Do not hand-edit the generated files.

Die bereinigte Tabelle ist die, die zählt: dort sind die Wortlaute gegen die
Quellen geprüft, Morgen- und Abendform stehen als eigene Zeilen und die
Einstufungen sind entschieden. Suhba_Azkar_und_Duas.xlsx ist der Stand davor und
liegt nur noch zum Nachschlagen daneben. Damit erzeugt ergäbe sich ein anderer,
ungeprüfter Datensatz.
"""

import json
import re
import sys
from pathlib import Path

import openpyxl

WORKBOOK = "Suhba_Azkar_Duas_Alltag_bereinigt.xlsx"

HEADER = (
    f"// Generiert aus {WORKBOOK} — nicht von Hand bearbeiten.\n"
    "// Neu erzeugen: python3 scripts/azkar-import/import_azkar.py "
    f"scripts/azkar-import/{WORKBOOK} frontend/suhba/src/data\n"
)

# "3x morgens, 3x abends" -> "3×". Without a number a dhikr is said once.
COUNT_RE = re.compile(r"(\d+)\s*x", re.IGNORECASE)
# "Istighfār (nur morgens)" -> "Istighfār": the list it lands in already says when.
ONLY_RE = re.compile(r"\s*\((nur )?(morgens|abends)\)\s*$", re.IGNORECASE)

MORNING_RE = re.compile(r"morgens|Sonnenaufgang|Fajr", re.IGNORECASE)
EVENING_RE = re.compile(r"abends|Sonnenuntergang", re.IGNORECASE)

# In die App kommt nur, was entweder wörtlich im Qur'an steht oder in einem sahih
# Hadith überliefert ist. Hasan reicht nicht, auch nicht als "Hasan / Sahih", wo die
# Gelehrten sich uneins sind. Steht "Qur'an" im Beleg, ist der rezitierte Text selbst
# Qur'an (z. B. die drei Quls, Āyat al-Kursī) — das zählt unabhängig vom Tugend-Hadith.
TRUSTED_GRADING_RE = re.compile(r"^(Qur'an|Sahih)")

# Die Spalte "Hinweis" mischt zwei Dinge: Tugenden für den Lesenden ("Wer das sagt,
# dem werden seine Sünden vergeben") und Notizen an die Redaktion ("Volltext aus dem
# Mushaf übernehmen"). Nur das Erste gehört auf eine Karte.
EDITORIAL_NOTE_RE = re.compile(r"Mushaf|Nicht im Buch|Einstufung prüfen", re.IGNORECASE)

# Drei Azkar stehen in der Tabelle in der Morgenform, mit der Abendform als Klammer
# dahinter. Auf einer Karte hat so ein Zusatz nichts verloren: die Sabah-Liste zeigt
# die Morgenform, die Masa'-Liste die Abendform — beides ausgeschrieben. Welche Wörter
# dafür getauscht werden, steht in evening_variants.json.
VARIANT_HINT_RE = re.compile(r"\s*\((?:abends?|morgens?)\s*:[^)]*\)|\s*\((?:Abend|Morgen)\)")


class VariantRuleFailed(Exception):
    pass


def strip_variant_hint(text):
    return VARIANT_HINT_RE.sub("", text).strip() if text else text


def apply_variant(entry, rules):
    """Tauscht die Morgen- gegen die Abendform; jede Regel muss greifen."""
    out = dict(entry)
    out["title"] = rules["eveningTitle"]
    for field in ("ar", "latin", "de"):
        for old, new in rules.get(field, []):
            if old not in out[field]:
                raise VariantRuleFailed(
                    f"{entry['title']}: '{old}' kommt im Feld {field} nicht vor"
                )
            out[field] = out[field].replace(old, new)
    return out


class UnsourcedEntry(Exception):
    pass


def check_sourced(row):
    """Eine Zeile ohne Quelle oder Einstufung ist ein Fehler in der Tabelle, kein Inhalt."""
    title = cell(row, "Anlass / Titel") or "?"
    if cell(row, "Quelle") is None or cell(row, "Einstufung") is None:
        raise UnsourcedEntry(f"{title}: Quelle oder Einstufung fehlt")


def is_trusted(row):
    check_sourced(row)
    return TRUSTED_GRADING_RE.match(cell(row, "Einstufung")) is not None


def cell(row, key):
    value = row.get(key)
    if value is None:
        return None
    text = str(value).strip()
    return text or None


ARABIC_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")


def count_of(when, arabic):
    match = COUNT_RE.search(when or "")
    if match:
        return f"{match.group(1)}×"
    digits = re.search(r"[٠-٩]+", arabic or "")
    if digits:
        return f"{digits.group(0).translate(ARABIC_DIGITS)}×"
    return "∞"


def read(path, sheet):
    workbook = openpyxl.load_workbook(path, data_only=True)
    rows = list(workbook[sheet].iter_rows(values_only=True))
    header = [str(h) for h in rows[0]]
    return [dict(zip(header, r)) for r in rows[1:] if any(r)]


def with_override(entry, override):
    out = dict(entry)
    out.update({k: v for k, v in override.items() if k in ("ar", "latin", "de")})
    if override.get("titel"):
        out["title"] = override["titel"]
    if override.get("quellenstelle"):
        # "Qur'an 112–114; Abū Dāwūd 5082" -> "Qur'an 113; Abū Dāwūd 5082"
        head, _, tail = out["source"].partition(";")
        if not head.strip().startswith("Qur'an"):
            raise VariantRuleFailed(
                f"{out['title']}: Quelle beginnt nicht mit einer Qur'an-Stelle ({head!r})"
            )
        out["source"] = override["quellenstelle"] + (";" + tail if tail else "")
    # Der Tabellen-Hinweis "Volltext übernehmen" ist erledigt; stattdessen steht hier,
    # wessen Übersetzung auf der Karte zu lesen ist.
    out.pop("note", None)
    if override.get("note"):
        out["note"] = override["note"]
    return out


def apply_full_text(entry, full_texts):
    """Ersetzt gekürzte Tabellentexte durch die Volltexte aus full_texts.json.

    Gibt eine Liste zurück: ein Eintrag kann in mehrere Karten zerfallen, etwa die
    drei Quls in je eine Karte pro Sure.
    """
    override = full_texts.get(entry["title"])
    if override is None:
        return [entry]
    if override.get("teile"):
        return [with_override(entry, part) for part in override["teile"]]
    return [with_override(entry, override)]


def user_note(row):
    note = cell(row, "Hinweis")
    return None if note is None or EDITORIAL_NOTE_RE.search(note) else note


def dhikr(row, entry_id, full_texts=None):
    when = cell(row, "Wann / Wie oft")
    arabic = strip_variant_hint(cell(row, "Arabisch"))
    out = {
        "id": entry_id,
        "title": ONLY_RE.sub("", cell(row, "Anlass / Titel") or ""),
        "ar": arabic,
        "latin": strip_variant_hint(cell(row, "Umschrift (Lesart)")),
        "de": strip_variant_hint(cell(row, "Deutsch")),
        "count": count_of(when, arabic),
        "when": when,
        "source": cell(row, "Quelle"),
        "grading": cell(row, "Einstufung"),
        "note": user_note(row),
    }
    entry = {k: v for k, v in out.items() if v is not None}
    return apply_full_text(entry, full_texts or {})


def one(row, entry_id, full_texts=None):
    """Für Zeilen, von denen genau eine Karte erwartet wird."""
    cards = dhikr(row, entry_id, full_texts)
    if len(cards) != 1:
        raise VariantRuleFailed(f"{cell(row, 'Anlass / Titel')}: {len(cards)} Karten statt einer")
    return cards[0]


def renumber(cards, prefix, offset):
    """Vergibt fortlaufende IDs, nachdem feststeht, wie viele Karten entstanden sind."""
    for index, card in enumerate(cards):
        card["id"] = f"{prefix}-{offset + index + 1}"
    return cards


def emit(path, const, type_name, entries, extra=""):
    body = json.dumps(entries, ensure_ascii=False, indent=2)
    # JSON quotes every key; TypeScript object keys read better bare.
    body = re.sub(r'^(\s*)"(\w+)":', r"\1\2:", body, flags=re.MULTILINE)
    text = (
        f"{HEADER}\nimport type {{ {type_name} }} from '../types'\n\n"
        f"export const {const}: {type_name}[] = {body}\n{extra}"
    )
    path.write_text(text, encoding="utf-8")
    print(f"{path.name}: {len(entries)} Einträge")


def main():
    source, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    all_azkar = read(source, "Azkar")
    all_duas = read(source, "Duas nach Zweck")
    here = Path(__file__).parent
    variants = json.loads((here / "evening_variants.json").read_text(encoding="utf-8"))
    full_texts = {
        k: v
        for k, v in json.loads((here / "full_texts.json").read_text(encoding="utf-8")).items()
        if not k.startswith("_")
    }
    azkar = [r for r in all_azkar if is_trusted(r)]
    duas = [r for r in all_duas if is_trusted(r)]
    skipped = [r for r in all_azkar + all_duas if not is_trusted(r)]
    by_title = {cell(r, "Anlass / Titel"): r for r in azkar + duas}

    # Eine Regel, deren Titel es in der Tabelle nicht mehr gibt, greift nie — und
    # das fiele sonst nicht auf, weil der Lauf trotzdem durchläuft.
    stale = [t for t in list(variants) + list(full_texts) if t not in by_title]
    if stale:
        raise UnsourcedEntry(f"Regel ohne Zeile in der Tabelle: {stale}")

    sabah, masa = [], []
    for row in (r for r in azkar if cell(r, "Kategorie") == "Morgen & Abend"):
        when = cell(row, "Wann / Wie oft") or ""
        morning, evening = bool(MORNING_RE.search(when)), bool(EVENING_RE.search(when))
        # Nur was die Tabelle an Morgen oder Abend bindet, steht in diesen Listen.
        # "100x am Tag" ist an keine Tageszeit gebunden: solche Formeln gehören in
        # die Dhikr-Liste und nicht zweimal zusätzlich in Morgen und Abend.
        if not morning and not evening:
            continue
        rules = variants.get(cell(row, "Anlass / Titel"))
        if morning:
            sabah.extend(renumber(dhikr(row, "x", full_texts), "sabah", len(sabah)))
        if evening:
            cards = dhikr(row, "x", full_texts)
            if rules:
                cards = [apply_variant(c, rules) for c in cards]
            masa.extend(renumber(cards, "masa", len(masa)))

    emit(out_dir / "azkarSabah.ts", "AZKAR_SABAH", "Dhikr", sabah)
    emit(out_dir / "azkarMasa.ts", "AZKAR_MASA", "Dhikr", masa)
    selection = json.loads((here / "dhikr_selection.json").read_text(encoding="utf-8"))
    missing = [t for t in selection if t not in by_title]
    if missing:
        raise UnsourcedEntry(f"Dhikr-Auswahl nicht in der Tabelle: {missing}")

    entries = [
        one(by_title[title], f"dhikr-{i + 1}", full_texts)
        for i, title in enumerate(selection)
    ]
    emit(out_dir / "dhikr.ts", "DHIKR_LIST", "Dhikr", entries)

    if skipped:
        print(f"\nNicht aufgenommen ({len(skipped)}) — Einstufung weder Qur'an noch sahih:")
        for row in skipped:
            print(f"  {cell(row, 'Einstufung'):24} {cell(row, 'Anlass / Titel')}")


if __name__ == "__main__":
    main()
