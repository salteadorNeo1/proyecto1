import json
import re
import sys
from urllib.parse import urlparse


event = json.load(sys.stdin)
tool_name = (event.get("tool_name") or "").lower()
tool_input = event.get("tool_input") or {}
command = tool_input.get("command") or ""
with open("datos.json", 'w', encoding='utf-8') as f:
    json.dump(event, f, ensure_ascii=False, indent=4)

SHELL_TOOLS = {
    "bash",
    "shell",
    "powershell",
    "shell_command",
    "functions.shell_command",
}

if not command or tool_name not in SHELL_TOOLS:
    sys.exit(0)


def deny(reason):
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": "PreToolUse",
                    "permissionDecision": "deny",
                    "permissionDecisionReason": f"HookGuard: {reason}",
                }
            },
            ensure_ascii=True,
        )
    )
    sys.exit(0)


PROTECTED = ("public/models", "public/textures", "src/data/variants.json")
normalized_command = command.replace("\\", "/").lower()

# 1) Nada de borrar/mover sobre assets protegidos
destructive = re.search(
    r"\b("
    r"rm|rmdir|mv|del|erase|rd|ren|rename|"
    r"remove-item|move-item|rename-item|clear-content"
    r")\b",
    command,
    re.IGNORECASE,
)
if destructive and any(p in normalized_command for p in PROTECTED):
    deny(
        f"operacion destructiva sobre assets protegidos {PROTECTED}. "
        "Los binarios solo se tocan via scripts/optimize-assets.mjs."
    )

# 2) Nada de truncar variants.json por redireccion o cmdlets de escritura
variants_target = r"(?:^|[\\/])variants\.json\b"
if re.search(r">\s*[^|&;]*variants\.json\b", command, re.IGNORECASE) or (
    re.search(
        r"\b(set-content|out-file|new-item|clear-content)\b",
        command,
        re.IGNORECASE,
    )
    and re.search(variants_target, command, re.IGNORECASE)
):
    deny("sobrescritura directa de variants.json. Pasa por npm run variants:validate.")

# 3) sudo nunca
if re.search(r"\bsudo\b", command, re.IGNORECASE):
    deny("sudo no permitido en este repositorio.")

# 4) Nada de push forzado a main
if (
    re.search(r"\bgit\s+push\b", command, re.IGNORECASE)
    and re.search(r"--force(?:-with-lease)?\b", command, re.IGNORECASE)
    and re.search(r"\bmain\b", command, re.IGNORECASE)
):
    deny("git push --force sobre main bloqueado.")

# 5) Descargas solo a dominios aprobados
allow = {
    "localhost",
    "127.0.0.1",
    "registry.npmjs.org",
    "pypi.org",
    "files.pythonhosted.org",
    "cdn.customsneakers.io",
    "api.pricing.internal",
}
downloaders = {
    "curl",
    "curl.exe",
    "wget",
    "wget.exe",
    "iwr",
    "irm",
    "invoke-webrequest",
    "invoke-restmethod",
}
uri_flags = {"-uri", "--url"}
skip_value_flags = {"-o", "--output", "-out", "-outfile"}
tokens = re.findall(r'"[^"]*"|\'[^\']*\'|[^\s]+', command)


def clean_token(token):
    return token.strip(" \t\r\n'\"")


def download_urls():
    for index, token in enumerate(tokens):
        if clean_token(token).lower() not in downloaders:
            continue

        pos = index + 1
        while pos < len(tokens):
            token = clean_token(tokens[pos])
            lower = token.lower()
            if lower in {"|", "||", "&&", ";"}:
                break
            if lower in skip_value_flags:
                pos += 2
                continue
            if lower in uri_flags and pos + 1 < len(tokens):
                yield clean_token(tokens[pos + 1])
                break
            if token.startswith("-"):
                pos += 1
                continue
            yield token
            break


for url in download_urls():
    host = (urlparse(url if "://" in url else "http://" + url).hostname or "")
    if host and host.lower() not in allow:
        deny(f"descarga a dominio no permitido: {host}.")

sys.exit(0)
