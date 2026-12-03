"""Servicio de IA: recibe una foto y devuelve nivel, confianza y tratamiento."""
import io
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from servicio import ajustes
from servicio.modelo_activo import gestor


@asynccontextmanager
async def ciclo(app: FastAPI):
    gestor.iniciar()
    yield
    gestor.detener()


app = FastAPI(title="Servicio de IA - Sigatoka Negra", lifespan=ciclo)


def _verificar_clave(x_api_key):
    if ajustes.CLAVE_IA and x_api_key != ajustes.CLAVE_IA:
        raise HTTPException(status_code=401, detail="Clave no válida")


@app.get("/salud")
def salud():
    modelo, version = gestor.obtener()
    return {"ok": True, "modelo_cargado": modelo is not None, "version_modelo": version}


@app.post("/analizar")
async def analizar(foto: UploadFile = File(...), x_api_key: str = Header(default="")):
    _verificar_clave(x_api_key)

    modelo, version = gestor.obtener()
    if modelo is None:
        raise HTTPException(status_code=503, detail="No hay un modelo activo. Entrena uno primero.")

    contenido = await foto.read()
    if len(contenido) > ajustes.LIMITE_BYTES:
        raise HTTPException(status_code=413, detail="La foto supera los 8 MB")

    try:
        Image.open(io.BytesIO(contenido)).verify()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status_code=400, detail="El archivo no es una imagen válida")

    res = modelo.predecir(io.BytesIO(contenido))
    nivel = int(res["nivel"])
    confianza = float(res["confianza"])
    umbral = float(getattr(modelo, "umbral", None) or ajustes.UMBRAL_POR_DEFECTO)
    concluyente = confianza >= umbral

    if concluyente:
        rec = ajustes.recomendacion(nivel)
    else:
        rec = {
            "diagnostico": "Resultado no concluyente",
            "tratamiento": "Repetir la foto",
            "mensaje": "La confianza es baja. Toma otra foto con buena luz y la hoja bien enfocada.",
            "video": "",
        }

    probs = res.get("probabilidades", [])
    if isinstance(probs, dict):
        probs = [probs[k] for k in sorted(probs)]
        return {
        "nivel": nivel,
        "confianza": round(confianza * 100, 1),
        "concluyente": concluyente,
        "diagnostico": rec["diagnostico"],
        "tratamiento": rec["tratamiento"],
        "mensaje": rec["mensaje"],
        "video": rec["video"],
        "probabilidades": [round(float(p) * 100, 1) for p in probs],
        "version_modelo": version,
    }