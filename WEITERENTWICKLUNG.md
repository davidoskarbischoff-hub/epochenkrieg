# Weiterentwicklung (ab 23.12.2026)

Auftrag (David): über mehrere Tage Stück für Stück besser werden, mit eigener Führung, sparsam. Epischer und imposanter.
Status: [x] fertig, [~] teilweise, [ ] offen

- [x] 1 Größenverhältnisse: Menschen kleiner, Gebäude deutlich größer (Haus mindestens 3 Menschen hoch), Burg/Hauptlager imposant. Umgesetzt: `FIGK` in render3d.js (Menschen ×0,72), Bauradien in data.js rund +35 %, `sy` im Manifest streckt flache Gebäude. Haus ist jetzt 3 Menschen hoch, Burg 5 bis 7. Selbstspiel Küste (Sieg Minute 26) und Kraterrand (offen nach 40) laufen normal.
- [x] 2 Figuren: 41 realistische Menschen aus MakeHuman mit Kleidung je Zeitalter, eigene Haltungen für Gewehr, Bogen, Schwert, Speer, Keule, Schild; Reiter sitzen richtig im Sattel; Pferde und Tiere abgerundet, Pferde in 5 Fellfarben; Arbeits-Haltungen auf echte Körper abgestimmt; Beine laufen im Bodentempo. Tiger und Säbelzahntiger neu und animiert. Werkzeug: tools/figuren/
- [~] 3 Animationen: zwei Sterbearten, Reiter stürzen vom Pferd, Tiere und Pferde mit eigener Sterbe-Bewegung, Sieger jubeln, Schiffe sinken, Flugzeuge trudeln ab, Panzer brennen aus (`RUIN.wrack`). Panzer und Flugzeuge zeigten in die falsche Richtung (behoben). Truppen im selben Trupp gehen im Gleichschritt (`opt.takt`). Offen: Füße am Hang (kaum sichtbar)
- [x] 4 Ego-Ansicht: Augenhöhe stimmt (Kopf-Knochen statt Modellhöhe), Schulterblick mit Mausrad heraus (Figur von hinten, weicht Wänden aus), Schritte je Boden, Klang nach Entfernung und Richtung, dichtes Gras um die Figur, Dächer von unten geschlossen, Figuren nah immer in voller Fassung
- [x] 5 Kampf-Wucht: 3D-Partikel, Einstürze mit Trümmern und Kamerabeben, Gefallene bleiben liegen, Pulverdampf an der Mündung, Einschläge nach Untergrund, echte Kampfrufe und Sturmgeschrei, Vogelschwärme über der Karte
- [~] 6 Balance: Normal-Partien dauern jetzt 42 bis 51 Minuten statt 17 bis 25 (Selbstspiel Berater gegen KI). KI-Rush stellt nach 9 Minuten auf Wirtschaft um, Hauptlager und Burg halten mehr aus. Offen: Schwer weiter messen, Einheiten je Zeitalter
- [~] 7 Echte Modelle: neu eine richtige Burg mit Bergfried, Steintürme (auch mit Kanone oder Ballon), Mauern, Tor, große Galeone mit Segeln in Teamfarbe, Schatzkiste, Fässer, Feuerstelle. Kanone, Musketen, Gewehre, Schwert, Säbel, Drachenschild, Axt und Hammer sind jetzt fotogescannt (Poly Haven). Offen: Graben, Bohrturm, Bomber-Bemalung
- [~] 8 Klang: Schritte und Hufe fertig (Ego und marschierende Truppen beim Heranzoomen). Stimmen fertig (Schreie, Sturm, Jubel, Ächzen, Sterben). Offen: Bau, Zeitalter-Musik
- [x] 9 Nebel des Krieges liegt jetzt auch auf Gras und Bäumen (vorher grün auf grauem Boden)
