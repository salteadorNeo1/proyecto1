import json
import re
import sys


event = json.load(sys.stdin)
prompt = event.get("prompt") or ""
if not prompt:
    sys.exit(0)

SECRET_PATTERNS = (
    (r"sk-[A-Za-z0-9]{20,}", "clave estilo OpenAI/price-service"),
    (r"AKIA[0-9A-Z]{16}", "AWS access key id"),
    (r"xox[baprs]-[A-Za-z0-9-]{10,}", "token de Slack"),
    (r"-----BEGIN[\s\S]*?PRIVATE KEY-----", "clave privada PEM"),
)

for pattern, label in SECRET_PATTERNS:
    if re.search(pattern, prompt):
        print(
            json.dumps(
                {
                    "decision": "block",
                    "reason": (
                        f"HookGuard: el prompt parece contener un {label}. "
                        "No pegues secretos; usa .env.local y variables de entorno."
                    ),
                },
            )
        )
        sys.exit(0)

context = "\n".join(
    (
        "Convenciones de CustomSneakers:",
        "Unidades en milímetros, eje Y hacia arriba (Y-up).",
        "src/data/variants.json es la única fuente de precios y combinaciones.",
        "Los .glb/.ktx2 de public/ son binarios versionados; edítalos solo vía scripts.",
        "Piezas en src/parts/, materiales en src/materials/.",
    )
)
print(
    json.dumps(
        {
            "hookSpecificOutput": {
                "hookEventName": "UserPromptSubmit",
                "additionalContext": context,
            }
        },
    )
)
sys.exit(0)
