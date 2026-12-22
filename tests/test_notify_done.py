import contextlib
import io
import json
import os
import runpy
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch


SCRIPT = Path(__file__).parents[1] / ".codex" / "hooks" / "notify_done.py"


class NotifyDoneTests(unittest.TestCase):
    def test_speaks_all_findings_in_a_long_summary(self):
        summary = (
            "Hallazgo uno: variants.json alimenta la lista de modelos y todos los precios del carrito. "
            "pieces no se usa en estos componentes; el visor carga el GLB monolítico running-shoe.glb. "
            "Hallazgo dos: los presets de color están duplicados en App.tsx. Si se añade una variante al JSON "
            "sin añadir su preset, elegirla puede dejar colors indefinido y romper el render. "
            "Hallazgo tres: el carrito confía en cualquier array leído de localStorage; no valida campos ni variantes. "
            "Datos corruptos podrían romper la vista o usar Classic como nombre y precio de respaldo. "
            "La escritura a localStorage tampoco captura errores. Hallazgo cuatro: cada miniatura crea un Canvas y "
            "SneakerModel clona materiales y genera texturas de lienzo sin liberarlos explícitamente. Con muchas líneas "
            "de carrito puede aumentar el uso de recursos. Hallazgo cinco: la miniatura tiene aria-label en un div sin "
            "rol, así que el nombre accesible puede no anunciarse."
        )
        self.assertGreater(len(summary), 600)
        with tempfile.TemporaryDirectory() as temp_dir:
            base = Path(temp_dir) / "CustomSneakers"
            base.mkdir()
            (base / "turn-start-long-test").write_text(
                str(time.time() - 100), encoding="utf-8"
            )
            captured = {}

            def fake_run(args, **kwargs):
                captured["text"] = os.environ.get("TTS_TEXT", "")

            stdout = io.StringIO()
            event = json.dumps(
                {"session_id": "long-test", "last_assistant_message": summary}
            )
            with (
                patch("tempfile.gettempdir", return_value=temp_dir),
                patch.dict(os.environ, {"CUSTOMSNEAKERS_TTS_THRESHOLD": "1"}),
                patch.object(sys, "stdin", io.StringIO(event)),
                patch.object(sys, "stdout", stdout),
                patch("subprocess.run", side_effect=fake_run),
                contextlib.redirect_stdout(stdout),
            ):
                with self.assertRaises(SystemExit) as result:
                    runpy.run_path(str(SCRIPT), run_name="__main__")

            self.assertEqual(result.exception.code, 0)
            self.assertEqual(stdout.getvalue().strip(), "{}")
            self.assertIn("nombre accesible puede no anunciarse", captured["text"])


if __name__ == "__main__":
    unittest.main()
