"""Carga el modelo activo y detecta cuando se activa otra versión."""
import json
import threading
import time

from nucleo.modelo import ModeloHibrido
from servicio import ajustes


class GestorModelo:
    def __init__(self):
        self.modelo = None
        self.version = None
        self._lock = threading.Lock()
        self._activo = False

    def _version_activa(self):
        if not ajustes.ARCHIVO_ACTIVO.exists():
            return None
        try:
            datos = json.loads(ajustes.ARCHIVO_ACTIVO.read_text(encoding="utf-8"))
        except Exception:
            return None
        return datos.get("version") or datos.get("activa")

    def _ruta_modelo(self, version):
        return ajustes.CARPETA_VERSIONES / version / "modelo.cnnsvm"

    def refrescar(self):
        """Carga la versión activa si cambió. Devuelve True si cargó algo nuevo."""
        version = self._version_activa()
        if not version or version == self.version:
            return False
        ruta = self._ruta_modelo(version)
        if not ruta.exists():
            return False
        nuevo = ModeloHibrido.cargar(str(ruta))
        with self._lock:
            self.modelo = nuevo
            self.version = version
        print(f"[servicio] Modelo cargado: {version}")
        return True

    def _vigilar(self):
        while self._activo:
            try:
                self.refrescar()
            except Exception as e:
                print(f"[servicio] No se pudo cargar el modelo: {e}")
            time.sleep(ajustes.SEGUNDOS_REVISION)

    def iniciar(self):
        self._activo = True
        try:
            self.refrescar()
        except Exception as e:
            print(f"[servicio] No se pudo cargar el modelo: {e}")
        threading.Thread(target=self._vigilar, daemon=True).start()

    def detener(self):
        self._activo = False

    def obtener(self):
        with self._lock:
            return self.modelo, self.version


gestor = GestorModelo()