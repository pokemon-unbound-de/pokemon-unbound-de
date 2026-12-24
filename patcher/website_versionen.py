"""Trägt die aktuellen Versionen in die fertige Webseite ein. Läuft beim Ausliefern nach sync_release.py.

python patcher/website_versionen.py <ordner der fertigen seite>

In website/ stehen nur Platzhalter wie {{V2}}, deshalb kann dort nie eine alte Nummer stehen bleiben.
Außerdem entstehen zwei feste Adressen, die immer zum neuesten Release führen: /aktuell/2x/ und /aktuell/1x/.
"""
import json
import re
import sys
from pathlib import Path


def werte(site):
    manifest = json.loads((site / "patcher/release.json").read_text(encoding="utf-8"))
    port = manifest["port"]

    def mb(pfad):
        return f"{(site / 'patcher' / pfad).stat().st_size / 1e6:.1f}".replace(".", ",")

    return {
        "V1": "v" + manifest["version"].lstrip("v"), "R1": manifest["releaseUrl"],
        "V2": "v" + port["version"].lstrip("v"), "R2": port["releaseUrl"],
        "P1FR": manifest["patch"], "S1FR": mb(manifest["patch"]),
        "P1EN": manifest["unboundPatch"], "S1EN": mb(manifest["unboundPatch"]),
        "P2FR": port["fireredPatch"], "S2FR": mb(port["fireredPatch"]),
        "P2EN": port["unboundPatch"], "S2EN": mb(port["unboundPatch"]),
    }


def main(site):
    w = werte(site)
    for name in ("index.html", "en/index.html", "seite.js"):
        datei = site / name
        text = re.sub(r"\{\{(\w+)\}\}", lambda m: w[m.group(1)], datei.read_text(encoding="utf-8"))
        datei.write_text(text, encoding="utf-8", newline="\n")
    for ordner, ziel in (("1x", w["R1"]), ("2x", w["R2"])):
        seite = site / "aktuell" / ordner
        seite.mkdir(parents=True, exist_ok=True)
        (seite / "index.html").write_text(
            '<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Neueste Version</title>'
            f'<meta http-equiv="refresh" content="0;url={ziel}"><a href="{ziel}">Neueste Version</a>\n', encoding="utf-8")
    print(w["V2"], w["V1"])


if __name__ == "__main__":
    main(Path(sys.argv[1]))
