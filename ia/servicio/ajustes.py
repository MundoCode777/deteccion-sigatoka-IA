"""Ajustes del servicio de IA: rutas, puerto, clave y recomendaciones por nivel."""
import os
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CARPETA_MODELOS = RAIZ / "modelos"
ARCHIVO_ACTIVO = CARPETA_MODELOS / "activo.json"
CARPETA_VERSIONES = CARPETA_MODELOS / "versiones"


def _leer_env():
    """Lee ia/.env sin necesitar librerías extra."""
    ruta = RAIZ / ".env"
    if not ruta.exists():
        return
    for linea in ruta.read_text(encoding="utf-8").splitlines():
        linea = linea.strip()
        if not linea or linea.startswith("#") or "=" not in linea:
            continue
        clave, valor = linea.split("=", 1)
        os.environ.setdefault(clave.strip(), valor.strip().strip('"').strip("'"))


_leer_env()

PUERTO = int(os.getenv("SERVICIO_PUERTO", "5000"))
CLAVE_IA = os.getenv("CLAVE_IA", "")
LIMITE_BYTES = 8 * 1024 * 1024  # 8 MB por foto
SEGUNDOS_REVISION = 5            # cada cuánto revisa si se activó otra versión
UMBRAL_POR_DEFECTO = 0.60

# Pon aquí los enlaces de tus videos cuando los tengas.
VIDEO_CIRUGIA = ""
VIDEO_DESHOJE = ""


def recomendacion(nivel: int) -> dict:
    """Tratamiento según el nivel (0-6)."""
    if nivel <= 1:
        return {
            "diagnostico": "Planta sana",
            "tratamiento": "Ninguno",
            "mensaje": "La hoja está sana. No necesita tratamiento.",
            "video": "",
        }
    if nivel <= 4:
        return {
            "diagnostico": "Sigatoka negra (etapa media)",
            "tratamiento": "Cirugía",
            "mensaje": "Retire solo la parte afectada de la hoja.",
            "video": VIDEO_CIRUGIA,
        }
    return {
        "diagnostico": "Sigatoka negra (etapa avanzada)",
        "tratamiento": "Deshoje",
        "mensaje": "Corte la hoja completa de la mata.",
        "video": VIDEO_DESHOJE,
    }