# Neuaufbau (ab 23.12.2026)

Ziel (David): Grafik so nah wie möglich an AAA, besser ausbalanciert, weniger Fehler, mehr eigene Ideen, besserer Ton und Musik.
Weg: Die Spielregeln bleiben und werden verbessert. Alles, was man sieht und hört, wird Stück für Stück neu gebaut, auf echten fotografierten Oberflächen (CC0).
Stil: ein lebendiges Brettspiel-Diorama. Die Figuren wirken wie bemalte Miniaturen in einer echten Landschaft.

Status: [x] fertig, [~] teilweise, [ ] offen

- [x] A Boden (`js/terrain3d.js`, `TER`): fotografierte Böden in 9 Schichten, Trampelpfade, Nebel und Grenzen im Boden. Ufer mit wechselnd breiten Stränden. Pfade stehen im Spielstand.
- [x] B Pflanzen (`js/flora3d.js`, `FLORA`): gezüchtete Bäume mit Rinde und Laub in 3 Detailstufen, neues Gras. Karten geprüft: Wüste, Canyon, Fjord, Inselreich, Delta, Küste.
- [x] C Licht und Himmel (`js/sky3d.js`, `SKY`): 6 echte Himmel als Lichtquelle. Regen macht Boden und Dächer nass, Nacht als helles Mondlicht. Idee für später: Tiefenunschärfe.
- [x] D Oberflächen (`js/surface3d.js`, `SURF`): Holz, Stein, Ziegel, Putz, Stoff, Leder, Metall auf allen Modellen, Schnee auf Dächern, echte Fels-Scans, Erzadern
- [x] E Wasser: Tiefe, Lichtnetze, Brandung, feines Glitzern
- [x] F Anzeigen im Spiel: schlanke Balken, dezente Zeichen statt Klötzen. Minikarte mit Fundorten und Weltwunder.
- [x] G Hauptmenü und Raum: Holztisch, Sessel, Büste, Leuchter, Parkett; Karte ohne Nebel; neues Titelbild aus der Spielgrafik
- [x] H Balance: KI-Stillstand (Rush, Leicht) behoben, Kampfwerte per Duell-Tabelle, Partien enden auf Normal nach rund 28 bis 42 Minuten
- [x] I Ton (`js/ambience.js`, `AMB`): Vögel, Wind, Brandung, Grillen, Regen, Feuer, Schlachtlärm nach Bildinhalt; echte Klingen, Gewehre, Kanonen, Trümmer. Musiklautstärke nach Messung angeglichen
- [x] J Eigene Ideen: Trampelpfade, umstürzende Bäume, Veteranen und Helden, Fundorte, Chronik mit Heereskurve, Weltwunder
- [x] K Fehlersuche, Leistung, Mehrspieler-Test (läuft nach jeder Runde; echte Grafikkarte prüft David)

Regeln: siehe CLAUDE.md. Test auf echter Grafikkarte macht David.
