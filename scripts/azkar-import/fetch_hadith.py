#!/usr/bin/env python3
"""Holt den arabischen Wortlaut der belegenden Hadithe nach hadith_texts.json.

    python3 scripts/azkar-import/fetch_hadith.py

Quelle ist die Ausgabe von fawazahmed0/hadith-api (arabischer Text der jeweiligen
Sammlung, dazu die englische Übersetzung von sunnah.com). Welcher Hadith zu welchem
Eintrag gehört, steht in hadith_refs.json.

Abgerufen wird über die Nummer, geprüft aber über den Text: steht die Wortfolge aus
'pruefung' nicht im geholten Hadith, bricht der Lauf ab. Eine Ausgabe, die anders
durchzählt, liefert so keinen falschen Beleg, sondern einen Fehler.

Was auf der Karte steht, schreibt dieses Skript nicht: die deutsche und englische
Fassung steht in hadith_wortlaut.json und ist von Hand gesetzt. Der hier geholte
arabische Text ist die Vorlage, gegen die sie sich prüfen lässt.
"""

import json
import re
import subprocess
import unicodedata
from pathlib import Path

API = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions"
HERE = Path(__file__).parent


class WrongHadith(Exception):
    pass


def bare(text):
    """Ohne Vokalzeichen und Schreibvarianten, nur zum Vergleichen, nie zum Anzeigen."""
    text = "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))
    text = re.sub(r"[ـٰ]", "", text)
    for variants, plain in (("أإآٱ", "ا"), ("ى", "ي"), ("ؤ", "و"), ("ئ", "ي"), ("ة", "ه")):
        for char in variants:
            text = text.replace(char, plain)
    return " ".join(re.sub(r"[^؀-ۿ\s]", " ", text).split())


def tidy(text):
    """Die Ausgabe trägt Zeilenumbrüche und arabische Satzzeichen mitten im Text."""
    return " ".join(text.replace("‏", " ").split())


def edition(name):
    # curl statt urllib: Python bringt auf macOS oft keine CA-Zertifikate mit.
    out = subprocess.run(
        ["curl", "-sS", "--fail", "--max-time", "120", f"{API}/{name}.json"],
        capture_output=True, text=True, check=True,
    ).stdout
    return {str(h["hadithnumber"]): h for h in json.loads(out)["hadiths"]}


def one_hadith(title, ref, books):
    collection, number = ref["sammlung"], ref["nummer"]
    if f"ara-{collection}" not in books:
        books[f"ara-{collection}"] = edition(f"ara-{collection}")
        books[f"eng-{collection}"] = edition(f"eng-{collection}")
    arabic = books[f"ara-{collection}"].get(number)
    if arabic is None:
        raise WrongHadith(f"{title}: {collection} {number} gibt es in der Ausgabe nicht")
    if bare(ref["pruefung"]) not in bare(arabic["text"]):
        raise WrongHadith(f"{title}: {collection} {number} enthält die geprüfte Wortfolge nicht")
    english = books[f"eng-{collection}"].get(number)
    return {
        "sammlung": collection,
        "nummer": number,
        "ar": tidy(arabic["text"]),
        "enAusgabe": tidy(english["text"]) if english else None,
    }


def main():
    refs = {
        k: v
        for k, v in json.loads((HERE / "hadith_refs.json").read_text(encoding="utf-8")).items()
        if not k.startswith("_")
    }
    books = {}
    doc = {
        "_herkunft": {
            "ausgabe": "fawazahmed0/hadith-api über cdn.jsdelivr.net",
            "arabisch": "Matn der jeweiligen Sammlung, mit Isnād",
            "englisch": "Übersetzung von sunnah.com, hier nur als Vergleichstext",
            "erzeugt_von": "scripts/azkar-import/fetch_hadith.py, Belege aus hadith_refs.json",
            "hinweis": (
                "Dieser Text geht nicht auf die Karte. Auf die Karte geht die Fassung aus "
                "hadith_wortlaut.json; der Text hier ist die Vorlage dafür."
            ),
        }
    }

    for title, ref in refs.items():
        # Eine Karte kann zwei Hadithe zitieren; dann steht in hadith_refs.json eine Liste.
        doc[title] = [one_hadith(title, r, books) for r in (ref if isinstance(ref, list) else [ref])]
        print(f"  {title}: " + ", ".join(f"{h['sammlung']} {h['nummer']}" for h in doc[title]))

    target = HERE / "hadith_texts.json"
    target.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"\n{target.name}: {len(refs)} Hadithe")


if __name__ == "__main__":
    main()
