"""Inicia el servicio de IA. Ejecutar:  python iniciar_servicio.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import uvicorn  # noqa: E402

from servicio import ajustes  # noqa: E402

if __name__ == "__main__":
    print(f"Servicio de IA en http://127.0.0.1:{ajustes.PUERTO}  (docs: /docs)")
    uvicorn.run("servicio.api:app", host="127.0.0.1", port=ajustes.PUERTO)