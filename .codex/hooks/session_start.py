import json
import subprocess
import sys


json.load(sys.stdin)

try:
    branch = subprocess.check_output(
        ["git", "branch", "--show-current"],
        text=True,
        stderr=subprocess.DEVNULL,
    ).strip()
except Exception:
    branch = "(sin git)"

print(
    json.dumps(
        {
            "hookSpecificOutput": {
                "hookEventName": "SessionStart",
                "additionalContext": f"CustomSneakers - rama actual: {branch}",
            }
        },
        ensure_ascii=True,
    )
)