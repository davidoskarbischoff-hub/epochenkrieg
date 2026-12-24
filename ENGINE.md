# Raus aus dem Browser: wann und wie? (Stand 24.12.2026)

## Kurz
Jetzt noch nicht wechseln. Der Browser bremst das Spiel im Moment nicht, ein Umzug würde aber lange jeden Fortschritt am Spiel selbst anhalten. Der sinnvolle Zwischenschritt ist die Desktop-App, die es schon gibt: gleiche Technik, eigenes Fenster, Installation wie ein normales Spiel, auch für Steam geeignet.

## Wann der Wechsel sinnvoll wird
Mindestens zwei davon sollten zutreffen:
1. **Das Spiel steht.** Kampagne, Balance und Bedienung sind so weit, dass sich an den Regeln kaum noch etwas ändert. Vorher würde alles doppelt gebaut.
2. **Fremde wollen es spielen.** Rund zehn Leute, die David nicht aus Höflichkeit kennen, spielen es zu Ende und fragen nach mehr.
3. **Die Technik ist wirklich am Ende.** In der Desktop-App auf einem mittleren Spiele-PC unter 40 Bilder pro Sekunde bei großen Schlachten, obwohl die Grafikstufe angepasst ist. Oder es sollen dauerhaft mehr als 200 Einheiten je Seite kämpfen.
4. **Es soll auf Konsole** oder mit Raytracing, großen Zwischensequenzen und Ähnlichem erscheinen. Das geht im Browser nicht.

## Welche Engine
| | Godot 4 | Unreal 5 | Unity |
|---|---|---|---|
| Kosten | frei | frei bis zu einer Umsatzgrenze, dann Anteil | je nach Umsatz Abo |
| Grafik | gut, etwas über dem heutigen Stand | mit Abstand am stärksten | sehr gut |
| Per Vibe Coding baubar | am besten: Szenen und Code sind reine Textdateien, lässt sich ohne Fenster testen | schwer: vieles steckt in Binärdateien und im Editor, jemand muss dort klicken | mittel |
| Rechner | normal | starker PC nötig | normal |

Empfehlung: **Godot 4**, wenn weiter ohne eigenes Programmieren gearbeitet wird. **Unreal** nur, wenn ein Mensch dazukommt, der den Editor bedient. Konditionen vor der Entscheidung noch einmal prüfen, sie ändern sich.

## Was mitkommt und was neu gebaut wird
- Kommt mit: alle Modelle (glTF), Texturen, Klänge, Musik, Texte und Dialoge, Zahlen aus `data.js`, Kartenregeln, Kapitel-Ideen, Oberflächen-Entwurf.
- Muss neu geschrieben werden: Spielablauf, KI, Wegfindung, Oberfläche, Mehrspieler, alle Shader (Boden, Wasser, Stoffe).
- Geht verloren oder wird schwerer: Mitspielen per Link ohne Installation.

## Was wir bis dahin tun, damit der Umzug leicht bleibt
- Zahlen und Texte in Datendateien halten (`data.js`, `kapitel.js`, Manifest), nicht im Ablauf verstecken.
- Spielregeln (`sim.js`, `ai.js`) von der Darstellung getrennt lassen. Das ist heute schon so.
- Modelle nur als glTF, Klänge als ogg oder mp3.

## Vorgeschlagener Weg
1. Desktop-App als Version 0.3 veröffentlichen und ein paar Leute testen lassen.
2. Bildrate auf deren Rechnern sammeln (Anzeige gibt es im Menü).
3. Erst dann entscheiden. Wenn ja: zuerst ein kleiner Versuch in Godot (eine Karte, eine Einheit, ein Gebäude) und direkt danebenlegen.
