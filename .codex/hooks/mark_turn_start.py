import json
import sys
import tempfile
import time
from pathlib import Path


def session_filename(session_id):
    safe_id = "".join(
        character if character.isalnum() or character in "-_" else "_"
        for character in str(session_id or "unknown")
    )
    return f"turn-start-{safe_id}"


try:
    event = json.load(sys.stdin)
except (json.JSONDecodeError, OSError):
    event = {}

base = Path(tempfile.gettempdir()) / "CustomSneakers"
base.mkdir(parents=True, exist_ok=True)
marker = base / session_filename(event.get("session_id"))
marker.write_text(str(time.time()), encoding="utf-8")

print("{}")
sys.exit(0)
