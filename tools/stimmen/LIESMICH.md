# Sprecher der Geschichte

Die Stimmen der Kampagne und des Chronisten kommen von **Qwen3-TTS 1.7B** (offenes Modell, Apache-2.0), gerechnet auf der eigenen Maschine.
Jede Figur hat eine erfundene Stimme (keine echte Person nachgemacht): `stimme/<figur>_<de|en>.ogg` ist die Hörprobe, nach der alle Sätze gesprochen werden.

Neue oder geänderte Sätze nachsprechen (in diesem Ordner):
1. einmalig: `python3 -m venv v`, darin `torch torchaudio qwen-tts faster-whisper num2words librosa soundfile huggingface_hub` installieren, Modelle `Qwen/Qwen3-TTS-12Hz-1.7B-Base` nach `m/Base` und `…-VoiceDesign` nach `m/VoiceDesign` laden
2. `node saetze.js` (braucht das npm-Paket `acorn`) sammelt alle Sätze → `auftrag.json`
3. `python sprechen.py` spricht alles, was in `out/` noch fehlt, und prüft jeden Satz mit Spracherkennung (bis zu 3 Versuche, Ergebnis `rep.json`)
4. `python packen.py ../../sounds/story` → Opus-Dateien und `liste.json`

Ein geänderter Satz hat eine neue Kennung und bleibt stumm, bis er nachgesprochen ist (das Spiel zeigt dann nur den Text). Neue Figur: `python stimmen.py …` (siehe Kopf der Datei).
