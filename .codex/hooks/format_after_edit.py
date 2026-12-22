import json
import re
import shutil
import subprocess
import sys
from pathlib import Path


FORMATTABLE_EXTENSIONS = {
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".mjs",
    ".cjs",
    ".json",
    ".css",
    ".scss",
    ".md",
}
FILE_LINE = re.compile(r"^\*\*\* (?:Add|Update) File: (.+?)\s*$")


def emit_block(message):
    print(json.dumps({"decision": "block", "reason": f"HookGuard: {message}"}))


def read_event():
    try:
        return json.load(sys.stdin)
    except (json.JSONDecodeError, OSError):
        return None


def repo_root():
    return Path(__file__).resolve().parents[2]


def changed_files(patch, root):
    selected = []
    seen = set()

    for line in patch.splitlines():
        match = FILE_LINE.match(line)
        if not match:
            continue

        try:
            candidate = (root / match.group(1).strip()).resolve()
            candidate.relative_to(root)
        except (OSError, RuntimeError, ValueError):
            continue

        if (
            candidate.is_file()
            and candidate.suffix.lower() in FORMATTABLE_EXTENSIONS
            and candidate not in seen
        ):
            seen.add(candidate)
            selected.append(candidate)

    return selected


def main():
    event = read_event()
    if not isinstance(event, dict) or event.get("tool_name") != "apply_patch":
        return 0

    tool_input = event.get("tool_input")
    patch = tool_input.get("command") if isinstance(tool_input, dict) else None
    if not isinstance(patch, str) or not patch:
        return 0

    try:
        root = repo_root()
        files = changed_files(patch, root)
    except (OSError, RuntimeError, ValueError):
        emit_block("could not safely determine the repository root.")
        return 0

    if not files:
        return 0

    prettier_cli = root / "node_modules" / "prettier" / "bin" / "prettier.cjs"
    node = shutil.which("node")
    if not prettier_cli.is_file() or not node:
        emit_block(
            "Prettier or Node.js is unavailable. Install Prettier in the project "
            "and apply the change again."
        )
        return 0

    try:
        result = subprocess.run(
            [node, str(prettier_cli), "--write", *(str(path) for path in files)],
            cwd=str(root),
            capture_output=True,
            text=True,
            timeout=20,
            check=False,
        )
    except subprocess.TimeoutExpired:
        emit_block("Prettier exceeded the 20-second file-formatting limit.")
        return 0
    except OSError:
        emit_block("could not start Prettier. Check the local Node.js installation.")
        return 0

    if result.returncode != 0:
        details = (result.stderr or result.stdout or "sin detalles").strip()
        details = " ".join(details.split())[:600]
        emit_block(f"Prettier failed to format the files: {details}")
        return 0

    formatted = [path.relative_to(root).as_posix() for path in files]
    context = "Prettier formatted: " + ", ".join(formatted)
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": "PostToolUse",
                    "additionalContext": context,
                }
            },
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        emit_block("an unexpected error occurred while running the formatter.")
        sys.exit(0)
