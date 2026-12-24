# Weiterentwicklung (ab 23.12.2026)

Auftrag (David): über mehrere Tage Stück für Stück besser werden, mit eigener Führung, sparsam. Epischer und imposanter.
Status: [x] fertig, [~] teilweise, [ ] offen

- [x] 1 Größenverhältnisse: Menschen kleiner, Gebäude deutlich größer (Haus mindestens 3 Menschen hoch), Burg/Hauptlager imposant. Umgesetzt: `FIGK` in render3d.js (Menschen ×0,72), Bauradien in data.js rund +35 %, `sy` im Manifest streckt flache Gebäude. Haus ist jetzt 3 Menschen hoch, Burg 5 bis 7. Selbstspiel Küste (Sieg Minute 26) und Kraterrand (offen nach 40) laufen normal.
- [x] 2 Figuren: 41 realistische Menschen aus MakeHuman mit Kleidung je Zeitalter, eigene Haltungen für Gewehr, Bogen, Schwert, Speer, Keule, Schild; Reiter sitzen richtig im Sattel; Pferde und Tiere abgerundet, Pferde in 5 Fellfarben; Arbeits-Haltungen auf echte Körper abgestimmt; Beine laufen im Bodentempo. Tiger und Säbelzahntiger neu und animiert. Werkzeug: tools/figuren/
- [~] 3 Animationen: zwei Sterbearten, Reiter stürzen vom Pferd, Tiere und Pferde mit eigener Sterbe-Bewegung, Sieger jubeln, Schiffe sinken, Flugzeuge trudeln ab, Panzer brennen aus (`RUIN.wrack`). Panzer und Flugzeuge zeigten in die falsche Richtung (behoben). Truppen im selben Trupp gehen im Gleichschritt (`opt.takt`). Offen: Füße am Hang (kaum sichtbar)
- [x] 4 Ego-Ansicht: Augenhöhe stimmt (Kopf-Knochen statt Modellhöhe), Schulterblick mit Mausrad heraus (Figur von hinten, weicht Wänden aus), Schritte je Boden, Klang nach Entfernung und Richtung, dichtes Gras um die Figur, Dächer von unten geschlossen, Figuren nah immer in voller Fassung
- [x] 5 Kampf-Wucht: 3D-Partikel, Einstürze mit Trümmern und Kamerabeben, Gefallene bleiben liegen, Pulverdampf an der Mündung, Einschläge nach Untergrund, echte Kampfrufe und Sturmgeschrei, Vogelschwärme über der Karte
- [x] 6 Balance: Normal-Partien dauern jetzt 42 bis 51 Minuten statt 17 bis 25 (Selbstspiel Berater gegen KI). KI-Rush stellt nach 9 Minuten auf Wirtschaft um, Hauptlager und Burg halten mehr aus. Selbstspiel mit Berater-Auto: Normal 32 bis 51 Minuten mit Siegen und Niederlagen, Leicht Sieg nach rund 21, Schwer Niederlage nach 15 bis 22 (fordernd). Einheiten je Zeitalter in kostengleichen Duellen gemessen und angeglichen (Bogenschütze und Sturmsoldat stärker, Schwertkämpfer etwas schwächer, Renault FT und Carro Veloce teurer, Banzai billiger)
- [x] 7 Echte Modelle: neu eine richtige Burg mit Bergfried, Steintürme (auch mit Kanone oder Ballon), Mauern, Tor, große Galeone mit Segeln in Teamfarbe, Schatzkiste, Fässer, Feuerstelle. Kanone, Musketen, Gewehre, Schwert, Säbel, Drachenschild, Axt und Hammer sind jetzt fotogescannt (Poly Haven). Bohrturm und Stellung haben jetzt echte Modelle (keine Lücke mehr). Residenzen und Kasernen ab dem Mittelalter, Häuser ab der Renaissance und die Raffinerie sind aus echten Fassaden-Scans zusammengesetzt (`waffen.mjs` `block()`). Auch Lager, Markt, Hafen, Flugplatz und die Hallen der Bronze- und Eisenzeit sind neu. Weltwunder ist eine Kathedrale mit Buntglasfenstern, Ausbauten haben echtes Beiwerk (Manifest `spec`). Stein- bis Eisenzeit: Langhaus, Rundhütte, Lehmhaus, Palisadenlager, Pfahlspeicher, Holztürme, Palisade und Tor aus Holz-, Stroh- und Lehm-Scans. Offen: Bauernhof und Mine im selben Stil
- [x] 8 Klang: Schritte und Hufe fertig (Ego und marschierende Truppen beim Heranzoomen). Stimmen fertig (Schreie, Sturm, Jubel, Ächzen, Sterben). Musik je Zeitalter mit echten Orchesteraufnahmen (Borodin, Grieg, Mendelssohn, Vivaldi, Brahms, Tschaikowski, Beethoven im Kampf), Stücke wechseln sich ab. Siedlung klingt: Amboss, Säge, Münzen, knarrendes Holz, Maschinen; Anklicken eines Gebäudes spielt seinen Klang
- [x] 9 Nebel des Krieges liegt jetzt auch auf Gras und Bäumen (vorher grün auf grauem Boden)
- [x] 10 Fahrzeuge der Weltkriegszeit: Renault FT und Carro Veloce waren so klein wie ein Mensch, alle Panzer jetzt in echten Verhältnissen; Haubitze, Škoda-Mörser und Dicke Bertha haben eigene Modelle (vorher dreimal derselbe Panzer), Jäger als getarnter Doppeldecker

## Nächste Runde (offen)
- [x] 11 Panzer und Geschütze mit Tarnanstrich, Ölspuren, Staub und Kratzern (Shader, `ID.tarn`), US-Jäger olivgrün mit Teamfarbe am Rumpf
- [x] 12 Bauernhof mit Scheune je Zeitalter (Holz und Stroh, Naturstein und Ziegel, Backstein und Schiefer), Mine ab der Industriezeit mit Förderturm und Maschinenhaus
- [x] 13 Rückstoß an Geschützen und Panzern beim Schuss, Pulverdampf auch bei Škoda, Mark I, Renault und Carro
- [x] 14 Schwer: erster Angriff später (560 s), etwas langsamerer Aufstieg. Berater-Auto hält jetzt 21 bis 25 Minuten durch (Flusstal weiter nur 13). Eine Bremse für das frühe KI-Heer brachte nichts und ist wieder draußen
- [ ] 15 Füße am Hang
- [x] 16 Uniformen und Hemden in Teamfarbe haben Falten und Gewebe statt einer glatten, knalligen Fläche
- [x] 17 Soldat der Industriezeit: Käppi, dunkle Jacke in Teamfarbe, graue Hose statt Tropenhelm und Hellblau. Tornister und Riemen sind offen (es fehlt ein passendes Modell)
- [x] 18 Weltkriegszeit: Granattrichter nach Einschlägen (Mulde, Wall, verbrannter Grund), Ketten- und Radspuren schwerer Fahrzeuge
- [ ] 19 Startbildschirm, Hauptmenü und Ladeablauf komplett neu, aufwendiger (Wunsch David 24.12.)
- [ ] 20 Spielanzeige (HUD) komplett neu, weg vom Indie-Look (Wunsch David 24.12.)
- [ ] 21 Geschichte mit Humor und Markenzeichen: Kampagne „Der Löffelkrieg“ und ein Chronist, der die Partie kommentiert (Wunsch David 24.12.)
- [ ] 22 Einschätzung Engine-Wechsel festhalten (Wunsch David 24.12.)
