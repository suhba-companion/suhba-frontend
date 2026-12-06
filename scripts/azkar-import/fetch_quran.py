#!/usr/bin/env python3
"""Holt Qur'an-Zitate aus einer verlässlichen Quelle in full_texts.json.

    python3 scripts/azkar-import/fetch_quran.py

Arabisch: Tanzil-Uthmani-Text. Deutsche Übersetzung: Bubenheim & Elyas (König-Fahd-
Komplex), die in deutschsprachigen Moscheen gebräuchliche Ausgabe. Englische
Übersetzung: Saheeh International, das Gegenstück dazu im englischsprachigen Raum.
Alles über api.alquran.cloud.

Die Tabelle bleibt Quelle für alles andere — für Qur'an-Text ist sie es nicht, weil sie
ihn teils abkürzt. Welche Einträge betroffen sind, steht in quran_refs.json.
Die Umschrift fasst dieses Skript nicht an: sie folgt dem Schema der App.
"""

import json
import subprocess
import sys
import unicodedata
from pathlib import Path

API = "https://api.alquran.cloud/v1"
ARABIC_EDITION = "quran-uthmani"
GERMAN_EDITION = "de.bubenheim"
ENGLISH_EDITION = "en.sahih"
# Umschrift von quran.com: wortweise, mit Diakritika (ʿ, ā, ū, dh) und damit im
# selben Schema wie der Rest der App. Die Alternative bei alquran.cloud ist für
# Englischsprachige gemacht ("a'uzoo", "iza") und enthält Trennfehler.
LATIN_API = "https://api.quran.com/api/v4"
HERE = Path(__file__).parent


# Die API liefert manche Verse mit BOM oder Richtungszeichen; die machen jeden
# Textvergleich kaputt, ohne dass man sie sieht.
INVISIBLE = dict.fromkeys(
    [0xFEFF, 0x200B, 0x200C, 0x200D, 0x200E, 0x200F, 0x202A, 0x202B, 0x202C, 0x202D, 0x202E]
)


def clean(text):
    return " ".join(text.translate(INVISIBLE).split())


def undotted(text):
    """Ohne Vokalzeichen — nur zum Vergleichen, nie zum Anzeigen."""
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


def strip_opening(verse, opening):
    """Schneidet die Basmala vom ersten Vers ab, falls die API sie angeklebt hat."""
    words = verse.split()
    count = len(opening.split())
    if undotted(" ".join(words[:count])) == undotted(opening):
        return " ".join(words[count:])
    return verse


def get_quran_com(path):
    out = subprocess.run(
        ["curl", "-sS", "--fail", "--max-time", "30", f"{LATIN_API}/{path}"],
        capture_output=True, text=True, check=True,
    ).stdout
    return json.loads(out)


def spell(verse):
    """Die Umschrift eines Verses; das Versende-Zeichen trägt keine."""
    return " ".join(
        w["transliteration"]["text"]
        for w in verse["words"]
        if w.get("char_type_name") == "word" and w.get("transliteration", {}).get("text")
    )


def latin(ref):
    fields = "words=true&word_fields=transliteration_text"
    if ":" in ref:
        verses = [get_quran_com(f"verses/by_key/{ref}?{fields}")["verse"]]
    else:
        verses = get_quran_com(f"verses/by_chapter/{ref}?{fields}&per_page=300")["verses"]
    # Jeder Vers endet mit einem Punkt, also beginnt auch jeder groß.
    sentences = [t[0].upper() + t[1:] for t in (spell(v) for v in verses) if t]
    return ". ".join(sentences) + "."


def get(path):
    # curl statt urllib: Python bringt auf macOS oft keine CA-Zertifikate mit.
    out = subprocess.run(
        ["curl", "-sS", "--fail", "--max-time", "30", f"{API}/{path}"],
        capture_output=True, text=True, check=True,
    ).stdout
    return json.loads(out)["data"]


def sura(number, edition):
    return [clean(a["text"]) for a in get(f"surah/{number}/{edition}")["ayahs"]]


def basmala(edition):
    """Aus 1:1 statt selbst getippt — im arabischen Text klebt sie sonst an Vers 1."""
    return clean(get(f"ayah/1:1/{edition}")["text"])


def render(refs, edition, strip_basmala):
    """Baut den Text einer Stelle; ganze Suren bekommen ihre Basmala auf eigene Zeile."""
    opening = basmala(edition)
    blocks = []
    for ref in refs:
        if ":" in ref:
            blocks.append(clean(get(f"ayah/{ref}/{edition}")["text"]))
            continue
        verses = sura(ref, edition)
        if strip_basmala:
            verses[0] = strip_opening(verses[0], opening)
        block = opening + "\n" + " ".join(verses)
        # Genau einmal: einmal als eigene Zeile, nie zusätzlich im ersten Vers.
        seen = undotted(block).count(undotted(opening))
        if seen != 1:
            raise ValueError(f"Sure {ref} ({edition}): Basmala {seen}x statt 1x")
        blocks.append(block)
    return "\n".join(blocks)


def main():
    refs = json.loads((HERE / "quran_refs.json").read_text(encoding="utf-8"))
    target = HERE / "full_texts.json"
    doc = json.loads(target.read_text(encoding="utf-8"))

    doc["_herkunft"] = {
        "arabisch": f"Tanzil {ARABIC_EDITION} über api.alquran.cloud",
        "deutsch": "Bubenheim & Elyas (König-Fahd-Komplex, Medina) über api.alquran.cloud",
        "englisch": "Saheeh International über api.alquran.cloud",
        "umschrift": (
            "Wortweise Umschrift von api.quran.com (v4), nur wo 'umschriftAusQuelle' "
            "gesetzt ist; sonst gilt die Umschrift der Tabelle"
        ),
        "erzeugt_von": "scripts/azkar-import/fetch_quran.py, Stellen aus quran_refs.json",
        "lizenz": (
            "Bubenheim & Elyas wird frei verbreitet und ist auf der Karte namentlich "
            "ausgewiesen. Saheeh International steht unter Copyright (Abul-Qasim "
            "Publishing House) und wird ebenfalls namentlich ausgewiesen; hier ist die "
            "Rechtslage enger als bei Bubenheim & Elyas. Vor Veröffentlichung die "
            "Nutzungsbedingungen beider Ausgaben prüfen."
        ),
    }

    for title, config in refs.items():
        if title.startswith("_"):
            continue

        from_source = config.get("umschriftAusQuelle", False)
        credit = "Übersetzung: Bubenheim & Elyas"
        credit_en = "Translation: Saheeh International"
        if from_source:
            credit += " · Umschrift: quran.com"
            credit_en += " · Transliteration: quran.com"
        # Der Hinweis der Tabelle gilt bei diesen Zeilen der Redaktion, nicht dem
        # Lesenden. Eine Tugend, die auf die Karte soll, steht deshalb hier.
        if config.get("tugend"):
            credit = f"{config['tugend']} · {credit}"
            credit_en = f"{config['tugendEn']} · {credit_en}"

        def build(places, into):
            into["ar"] = render(places, ARABIC_EDITION, strip_basmala=True)
            into["de"] = render(places, GERMAN_EDITION, strip_basmala=False)
            into["en"] = render(places, ENGLISH_EDITION, strip_basmala=False)
            if from_source:
                opening = latin("1:1")
                into["latin"] = "\n".join(
                    (opening + "\n" + latin(r)) if ":" not in r else latin(r)
                    for r in places
                )
            else:
                # Ohne Flag gilt die Umschrift der Tabelle; die fasst dieses Skript nicht an.
                into.pop("latin", None)
            into["note"] = credit
            into["noteEn"] = credit_en
            return into

        entry = doc.setdefault(title, {})
        cards = config.get("einzelkarten")
        if cards:
            # Eine Karte je Sure statt aller auf einmal.
            entry.clear()
            entry["teile"] = [
                build([c["stelle"]], {
                    "titel": c["titel"],
                    "titelEn": c.get("titelEn", c["titel"]),
                    # Die Tabelle nennt die Stelle für alle drei zusammen; jede
                    # Einzelkarte soll ihre eigene Sure ausweisen.
                    "quellenstelle": f"Qur'an {c['stelle']}",
                })
                for c in cards
            ]
            print(f"  {title}: {len(cards)} Einzelkarten "
                  f"({', '.join(c['titel'] for c in cards)})")
        else:
            entry.pop("teile", None)
            build(config["stellen"], entry)
            print(f"  {title}: {', '.join(config['stellen'])}")

    target.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"\n{target.name} aktualisiert")


if __name__ == "__main__":
    main()
