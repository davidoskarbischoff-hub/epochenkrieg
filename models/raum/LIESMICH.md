# models/raum – das Kaminzimmer

Ein fertiges Zimmer in echten Metern (Tischplatte = Höhe 0), gebaut in Blender und mit fertig gerechnetem Licht:

- `raum.glb` – Wände, Möbel, Tisch, Kleinteile (Quellen: Poly Haven, CC0, siehe `models/CREDITS.md`)
- `licht.webp` / `feuer.webp` – Lichtbild für Wände, Boden und Tisch (Raumlicht und Kaminfeuer getrennt, damit das Feuer im Spiel flackern kann)
- `rundum.webp` – Rundumbild für Spiegelungen auf Messing, Glas und Lack

Neu bauen: `tools/raum/` (Reihenfolge `bilder.py` → `raum.py … backen` → `pack.mjs` und `pack.py`, Aufruf steht jeweils in der ersten Zeile). Im Spiel: `js/room.js`.
