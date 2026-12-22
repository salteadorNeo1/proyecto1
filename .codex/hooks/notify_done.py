import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path


def emit_ok():
    print("{}")
    sys.exit(0)


def session_filename(session_id):
    safe_id = "".join(
        character if character.isalnum() or character in "-_" else "_"
        for character in str(session_id or "unknown")
    )
    return f"turn-start-{safe_id}"


def clean_for_speech(text):
    emoji_ranges = (
        (0x1F000, 0x1FAFF),
        (0x2600, 0x27BF),
        (0xFE00, 0xFE0F),
        (0x1F1E6, 0x1F1FF),
    )
    cleaned = []
    for character in text:
        codepoint = ord(character)
        if character in "\u200d\u20e3" or any(
            start <= codepoint <= end for start, end in emoji_ranges
        ):
            continue
        cleaned.append(character if character.isprintable() else " ")
    return " ".join("".join(cleaned).split())


try:
    event = json.load(sys.stdin)
except (json.JSONDecodeError, OSError):
    event = {}

session_id = event.get("session_id") or "unknown"
summary = str(event.get("last_assistant_message") or "")[:1000]
base = Path(tempfile.gettempdir()) / "CustomSneakers"
marker = base / session_filename(session_id)
duration = 0

try:
    start = float(marker.read_text(encoding="utf-8"))
    duration = round(time.time() - start)
except (OSError, ValueError, TypeError):
    duration = 0
finally:
    marker.unlink(missing_ok=True)

try:
    threshold = int(os.environ.get("CUSTOMSNEAKERS_TTS_THRESHOLD", "90"))
except ValueError:
    threshold = 90

if duration < threshold:
    emit_ok()

spoken_summary = clean_for_speech(summary)
speech_text = f"CustomSneakers. Turno terminado en {duration} segundos. Resumen: {spoken_summary}"
os.environ["TTS_TEXT"] = speech_text

try:
    subprocess.run(
        [
            "powershell",
            "-NoProfile",
            "-Command",
            "Add-Type -AssemblyName System.Speech; "
            "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
            "$s.Rate = 2; "
            "$s.Speak($env:TTS_TEXT)",
        ],
        timeout=32,
        check=False,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
except Exception:
    pass

emit_ok()
