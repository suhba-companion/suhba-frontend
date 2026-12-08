#!/usr/bin/env python3
"""Turn the curated Azkar/Duas workbook into the app's TypeScript data files.

Usage:
    python3 scripts/azkar-import/import_azkar.py \
        scripts/azkar-import/Suhba_Azkar_Duas_Alltag_bereinigt.xlsx \
        frontend/suhba/src/data

The workbook is the source of truth: every text, source reference and grading in
the generated files comes from it, so re-running this after an edit is the way to
change the content. Do not hand-edit the generated files.

Englisch kommt aus zwei Quellen daneben: Qur'an-Text als Saheeh International aus
full_texts.json (von fetch_quran.py geholt), alles Übrige aus en_translations.json,
dessen Schlüssel die Titel aus der Tabelle sind. Eine Zeile, die eine Karte erzeugt,
aber dort fehlt, bricht den Lauf ab — deutsche Texte sollen nicht stillschweigend in
der englischen Karte landen.

Die bereinigte Tabelle ist die, die zählt: dort sind die Wortlaute gegen die
Quellen geprüft, Morgen- und Abendform stehen als eigene Zeilen und die
Einstufungen sind entschieden. Suhba_Azkar_und_Duas.xlsx ist der Stand davor und
liegt nur noch zum Nachschlagen daneben. Damit erzeugt ergäbe sich ein anderer,
ungeprüfter Datensatz.
"""

import collections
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


# "3x morgens, 3x abends" und die Einstufung sind kurze, wiederkehrende Formeln —
# die gehören nicht in en_translations.json, sondern hierher. Ein unbekannter Wert
# bricht den Lauf ab, damit eine neue Tabellenformulierung nicht auf Deutsch in der
# englischen Karte landet.
WHEN_EN = {
    "1x morgens, 1x abends": "1x in the morning, 1x in the evening",
    "je 3x morgens, 3x abends": "3x each in the morning and in the evening",
    "1x morgens": "1x in the morning",
    "100x morgens, 100x abends": "100x in the morning, 100x in the evening",
    "3x morgens": "3x in the morning",
    "1x morgens, 1x abends, vor dem Schlafen": "1x in the morning, 1x in the evening, before sleeping",
    "3x morgens, 3x abends": "3x in the morning, 3x in the evening",
    "1x abends": "1x in the evening",
    "1x in der Nacht": "1x during the night",
    "33x nach jedem Pflichtgebet": "33x after every obligatory prayer",
    "1x als Hundertstes": "1x as the hundredth",
    "jederzeit": "any time",
    "100x am Tag": "100x a day",
    "1x in der Nacht": "1x at night",
}

GRADING_EN = {
    "Qur'an": "Qur'an",
    "Sahih": "Sahih",
    "Qur'an / Tugend hasan": "Qur'an / virtue hasan",
    "Qur'an / Sahih": "Qur'an / Sahih",
}


# Was neben der Tabelle steht und jede Karte zusammen braucht: die Qur'an-Volltexte,
# die englischen Entsprechungen und die Hadithe in Worten.
Texts = collections.namedtuple("Texts", "voll englisch hadith")


def without_notes(doc):
    """Die Konfigurationsdateien tragen ihre Erklärung als '_hinweis' neben den Daten."""
    return {k: v for k, v in doc.items() if not k.startswith("_")}


class MissingEnglish(Exception):
    pass


def translate(table, value, field):
    if value is None:
        return None
    try:
        return table[value]
    except KeyError:
        raise MissingEnglish(f"Keine englische Entsprechung fuer {field}: {value!r}") from None


class VariantRuleFailed(Exception):
    pass


def strip_variant_hint(text):
    return VARIANT_HINT_RE.sub("", text).strip() if text else text


def apply_variant(entry, rules):
    """Tauscht die Morgen- gegen die Abendform; jede Regel muss greifen."""
    out = dict(entry)
    out["title"] = rules["eveningTitle"]
    # Der Abendtitel ist eine Umschrift und gilt in beiden Sprachen, solange die
    # Regel nichts Eigenes vorgibt.
    if "titleEn" in out:
        out["titleEn"] = rules.get("eveningTitleEn", rules["eveningTitle"])
    for field in ("ar", "latin", "de", "en"):
        if field not in out:
            continue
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
    out.update({k: v for k, v in override.items() if k in ("ar", "latin", "de", "en")})
    if override.get("titel"):
        out["title"] = override["titel"]
    if override.get("titelEn"):
        out["titleEn"] = override["titelEn"]
    if override.get("quellenstelle"):
        # "Qur'an 112–114; Abū Dāwūd 5082" -> "Qur'an 113; Abū Dāwūd 5082"
        head, _, tail = out["source"].partition(";")
        if not head.strip().startswith("Qur'an"):
            raise VariantRuleFailed(
                f"{out['title']}: Quelle beginnt nicht mit einer Qur'an-Stelle ({head!r})"
            )
        out["source"] = override["quellenstelle"] + (";" + tail if tail else "")
    # Der Hinweis der Tabelle fällt hier weg: bei den Qur'an-Zeilen ist er an die
    # Redaktion gerichtet ("Volltext übernehmen", "bewusst beibehalten") und hat auf
    # einer Karte nichts verloren. Was stattdessen draufsteht, entscheidet
    # quran_refs.json: der Übersetzungsnachweis, davor auf Wunsch eine Tugend.
    out.pop("note", None)
    out.pop("noteEn", None)
    if override.get("note"):
        out["note"] = override["note"]
    if override.get("noteEn"):
        out["noteEn"] = override["noteEn"]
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


def dhikr(row, entry_id, texts):
    when = cell(row, "Wann / Wie oft")
    arabic = strip_variant_hint(cell(row, "Arabisch"))
    raw_title = cell(row, "Anlass / Titel")
    en = texts.englisch.get(raw_title)
    if en is None:
        raise MissingEnglish(f"Keine englische Uebersetzung fuer {raw_title!r} in en_translations.json")
    # Steht der Hadith in Worten auf der Karte, fällt der Hinweis der Tabelle weg: er
    # sagt bei diesen Zeilen dasselbe noch einmal, nur kürzer. Was er darüber hinaus
    # festhält, ist an die Redaktion gerichtet und bleibt in der Tabelle.
    wording = texts.hadith.get(raw_title)
    note = None if wording else user_note(row)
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
        "hadith": wording["de"] if wording else None,
        "note": note,
        # Ohne Gegenstueck bleibt das Feld leer und die Karte faellt auf Deutsch
        # zurueck; der Qur'an-Text kommt gleich aus full_texts.json dazu.
        "titleEn": en.get("title"),
        "en": en.get("text"),
        "whenEn": translate(WHEN_EN, when, "when"),
        "gradingEn": translate(GRADING_EN, cell(row, "Einstufung"), "grading"),
        "hadithEn": wording["en"] if wording else None,
        "noteEn": en.get("note") if note is not None else None,
    }
    entry = {k: v for k, v in out.items() if v is not None}
    return apply_full_text(entry, texts.voll)


def one(row, entry_id, texts):
    """Für Zeilen, von denen genau eine Karte erwartet wird."""
    cards = dhikr(row, entry_id, texts)
    if len(cards) != 1:
        raise VariantRuleFailed(f"{cell(row, 'Anlass / Titel')}: {len(cards)} Karten statt einer")
    return cards[0]


class DuplicateFormula(Exception):
    pass


def selected(item, by_title, entry_id, texts):
    """Eine Karte der Dhikr-Liste, aus einer Tabellenzeile oder aus zweien.

    Zwei Zeilen können denselben Wortlaut tragen und sich nur im Anlass
    unterscheiden, das Tahlīl etwa als Hundertstes nach dem Gebet und als 100x am
    Tag. Zweimal dieselbe Karte zu zeigen, sieht wie ein Fehler aus; die Karte nennt
    stattdessen beide Anlässe und beide Quellen.
    """
    if isinstance(item, str):
        return one(by_title[item], entry_id, texts)
    card = one(by_title[item["titel"]], entry_id, texts)
    merged = one(by_title[item["zusammen_mit"]], entry_id, texts)
    if card["ar"] != merged["ar"]:
        raise DuplicateFormula(
            f"{item['titel']} und {item['zusammen_mit']} führen nicht denselben "
            "arabischen Text, zusammenziehen geht nicht mehr"
        )
    card["when"], card["whenEn"], card["source"] = item["wann"], item["wannEn"], item["quelle"]
    return card


def titles_of(selection):
    for item in selection:
        if isinstance(item, str):
            yield item
        else:
            yield item["titel"]
            yield item["zusammen_mit"]


def renumber(cards, prefix, offset):
    """Vergibt fortlaufende IDs, nachdem feststeht, wie viele Karten entstanden sind."""
    for index, card in enumerate(cards):
        card["id"] = f"{prefix}-{offset + index + 1}"
    return cards


def short_source(source):
    """Nur die Fundstelle, ohne den erklaerenden Zusatz dahinter.

    "Qur'an 2:255; Tugend morgens/abends: an-Nasāʾī, al-Ḥākim" -> "Qur'an 2:255"

    Parallele Belege vor dem Semikolon bleiben stehen: dass al-Bukhārī und Muslim
    dieselbe Ueberlieferung bringen, ist eine Information und kein Zusatz.
    """
    return source.partition(";")[0].strip()


def hadith_grading(grading, source):
    """Die Einstufung, sofern die Quellzeile ueberhaupt eine traegt.

    Steht in der Quellzeile der Qur'an, faellt die Einstufung ganz weg. Der Vers
    steht im Qur'an, das sagt die Quelle schon, und eingestuft wuerde dort nicht
    der Text, sondern der Hadith ueber seine Tugend:
    "Qur'an"                neben "Qur'an 2:255"  -> None
    "Qur'an / Tugend hasan" neben "Qur'an 112"    -> None

    Nennt die Quellzeile dagegen einen Hadith, bleibt dessen Einstufung stehen,
    auch wenn der Text selbst aus dem Qur'an stammt:
    "Qur'an / Sahih"        neben "al-Bukhari 5009" -> "Sahih"
    """
    if source.startswith("Qur'an"):
        return None
    parts = [part.strip() for part in grading.split("/") if part.strip() != "Qur'an"]
    return " / ".join(parts) or None


def finalize(lists, titles):
    """Letzter Schliff, unmittelbar vor dem Schreiben.

    Laeuft bewusst ganz am Ende: bis hierher sprechen evening_variants.json,
    masa_extra.json, dhikr_selection.json und die Dublettenpruefung die Karten
    ueber ihren Tabellentitel an, der darf also vorher nicht wechseln.
    """
    seen = set()
    for cards in lists:
        for card in cards:
            card["source"] = short_source(card["source"])
            for field in ("grading", "gradingEn"):
                if field in card:
                    kept = hadith_grading(card[field], card["source"])
                    if kept is None:
                        del card[field]
                    else:
                        card[field] = kept
            rename = titles.get(card["title"])
            if rename is not None:
                seen.add(card["title"])
                card["title"] = rename["de"]
                card["titleEn"] = rename["en"]
    stale = [t for t in titles if t not in seen]
    if stale:
        raise UnsourcedEntry(f"titles.json nennt Titel, die keine Karte traegt: {stale}")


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
    masa_extra = without_notes(json.loads((here / "masa_extra.json").read_text(encoding="utf-8")))
    english = without_notes(json.loads((here / "en_translations.json").read_text(encoding="utf-8")))
    full_texts = without_notes(json.loads((here / "full_texts.json").read_text(encoding="utf-8")))
    hadith = without_notes(json.loads((here / "hadith_wortlaut.json").read_text(encoding="utf-8")))
    hadith_refs = without_notes(json.loads((here / "hadith_refs.json").read_text(encoding="utf-8")))
    texts = Texts(full_texts, english, hadith)
    azkar = [r for r in all_azkar if is_trusted(r)]
    duas = [r for r in all_duas if is_trusted(r)]
    skipped = [r for r in all_azkar + all_duas if not is_trusted(r)]
    by_title = {cell(r, "Anlass / Titel"): r for r in azkar + duas}

    # Eine Regel, deren Titel es in der Tabelle nicht mehr gibt, greift nie — und
    # das fiele sonst nicht auf, weil der Lauf trotzdem durchläuft.
    stale = [
        t
        for t in list(variants) + list(full_texts) + list(english) + list(masa_extra) + list(hadith)
        if t not in by_title
    ]
    if stale:
        raise UnsourcedEntry(f"Regel ohne Zeile in der Tabelle: {stale}")

    # Kein Wortlaut ohne geprüften Beleg und kein Beleg ohne Wortlaut: sonst stünde
    # auf einer Karte ein Hadith, dessen arabische Vorlage niemand geholt hat.
    unpaired = set(hadith) ^ set(hadith_refs)
    if unpaired:
        raise UnsourcedEntry(
            f"hadith_wortlaut.json und hadith_refs.json decken sich nicht: {sorted(unpaired)}"
        )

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
            sabah.extend(renumber(dhikr(row, "x", texts), "sabah", len(sabah)))
        if evening:
            cards = dhikr(row, "x", texts)
            if rules:
                cards = [apply_variant(c, rules) for c in cards]
            masa.extend(renumber(cards, "masa", len(masa)))

    # Was die Quelle an die Nacht bindet, steht in einer anderen Kategorie der
    # Tabelle, gehört aber zum Abend: die Nacht beginnt mit dem Maghrib.
    for title, place in masa_extra.items():
        after = [i for i, c in enumerate(masa) if c["title"] == place["nach"]]
        if not after:
            raise UnsourcedEntry(f"{title}: Karte '{place['nach']}' steht nicht in der Masa'-Liste")
        for offset, card in enumerate(dhikr(by_title[title], "x", texts)):
            masa.insert(after[0] + 1 + offset, card)
    renumber(masa, "masa", 0)

    selection = json.loads((here / "dhikr_selection.json").read_text(encoding="utf-8"))["auswahl"]
    missing = [t for t in titles_of(selection) if t not in by_title]
    if missing:
        raise UnsourcedEntry(f"Dhikr-Auswahl nicht in der Tabelle: {missing}")

    entries = [
        selected(item, by_title, f"dhikr-{i + 1}", texts)
        for i, item in enumerate(selection)
    ]
    formulas = collections.Counter(e["ar"] for e in entries)
    twice = [text for text, n in formulas.items() if n > 1]
    if twice:
        raise DuplicateFormula(
            "Dieselbe Formel steht zweimal in der Dhikr-Liste: "
            + "; ".join(e["title"] for e in entries if e["ar"] in twice)
        )
    titles = json.loads((here / "titles.json").read_text(encoding="utf-8"))["titel"]
    finalize([sabah, masa, entries], titles)

    emit(out_dir / "azkarSabah.ts", "AZKAR_SABAH", "Dhikr", sabah)
    emit(out_dir / "azkarMasa.ts", "AZKAR_MASA", "Dhikr", masa)
    emit(out_dir / "dhikr.ts", "DHIKR_LIST", "Dhikr", entries)

    if skipped:
        print(f"\nNicht aufgenommen ({len(skipped)}) — Einstufung weder Qur'an noch sahih:")
        for row in skipped:
            print(f"  {cell(row, 'Einstufung'):24} {cell(row, 'Anlass / Titel')}")


if __name__ == "__main__":
    main()
