# Neuaufbau (ab 23.12.2026)

Ziel (David): Grafik so nah wie möglich an AAA, besser ausbalanciert, weniger Fehler, mehr eigene Ideen, besserer Ton und Musik.
Weg: Die Spielregeln bleiben und werden verbessert. Alles, was man sieht und hört, wird Stück für Stück neu gebaut, auf echten fotografierten Oberflächen (CC0).
Stil: ein lebendiges Brettspiel-Diorama. Die Figuren wirken wie bemalte Miniaturen in einer echten Landschaft.

Status: [x] fertig, [~] teilweise, [ ] offen

- [x] A Boden (`js/terrain3d.js`, `TER`): fotografierte Böden in 9 Schichten, Trampelpfade, Nebel und Grenzen im Boden. Ufer mit wechselnd breiten Stränden. Offen: Pfade im Spielstand.
- [x] B Pflanzen (`js/flora3d.js`, `FLORA`): gezüchtete Bäume mit Rinde und Laub in 3 Detailstufen, neues Gras. Offen: Blick auf alle Karten.
- [~] C Licht und Himmel (`js/sky3d.js`, `SKY`): 6 echte Himmel als Lichtquelle. Offen: Nässe bei Regen, Nacht prüfen, Tiefenunschärfe.
- [x] D Oberflächen (`js/surface3d.js`, `SURF`): Holz, Stein, Ziegel, Putz, Stoff, Leder, Metall auf allen Modellen, Schnee auf Dächern, echte Fels-Scans, Erzadern
- [~] E Wasser: Tiefe, Lichtnetze, Brandung. Offen: Feinschliff.
- [~] F Anzeigen im Spiel: schlanke Balken, dezente Zeichen statt Klötzen. Offen: Minikarte
- [~] G Hauptmenü und Raum: Holztisch, Sessel, Büste, Leuchter, Parkett; Karte ohne Nebel. Offen: neues Titelbild aus der neuen Grafik
- [ ] H Balance (Selbstspiel messen)
- [~] I Ton (`js/ambience.js`, `AMB`): Vögel, Wind, Brandung, Grillen, Regen, Feuer, Schlachtlärm nach Bildinhalt; echte Klingen, Gewehre, Kanonen, Trümmer. Offen: Musikwechsel prüfen
- [ ] J Eigene Ideen (Trampelpfade und umstürzende Bäume fertig; Veteranen, Ereignisse, Chronik am Ende)
- [ ] K Fehlersuche, Leistung, Mehrspieler-Test

Regeln: siehe CLAUDE.md. Test auf echter Grafikkarte macht David.
