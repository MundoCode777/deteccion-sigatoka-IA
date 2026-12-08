import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Loader2, ScanSearch } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { listarLotes, analizarFoto } from "../api/detecciones";
import { reducirFoto, obtenerUbicacion } from "../utils/imagen";
import { alertaError } from "../utils/alertas";
import SelectorFoto from "../components/deteccion/SelectorFoto";
import ResultadoAnalisis from "../components/deteccion/ResultadoAnalisis";
import HistorialDetecciones from "../components/deteccion/HistorialDetecciones";

export default function Deteccion() {
  const { tiene, getToken } = useAuth();
  const puedeCrear = tiene("detecciones.crear");
  const puedeVer = tiene("detecciones.ver");

  const [pestana, setPestana] = useState(puedeCrear ? "analizar" : "historial");
  const [lotes, setLotes] = useState([]);
  const [loteId, setLoteId] = useState("");
  const [archivo, setArchivo] = useState(null);
  const [vista, setVista] = useState("");
  const [usarUbicacion, setUsarUbicacion] = useState(true);
  const [analizando, setAnalizando] = useState(false);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    listarLotes(getToken())
      .then(setLotes)
      .catch((e) => alertaError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (vista) URL.revokeObjectURL(vista);
    };
  }, [vista]);

  const elegirFoto = (nuevo) => {
    setArchivo(nuevo);
    setVista(URL.createObjectURL(nuevo));
    setResultado(null);
  };

  const quitarFoto = () => {
    setArchivo(null);
    setVista("");
  };

  const nuevoAnalisis = () => {
    setResultado(null);
    quitarFoto();
  };

  const analizar = async () => {
    if (!loteId) return alertaError("Elige el lote donde tomaste la foto");
    if (!archivo) return alertaError("Toma o sube una foto primero");

    setAnalizando(true);
    try {
      const foto = await reducirFoto(archivo);
      const posicion = usarUbicacion ? await obtenerUbicacion() : null;
      const r = await analizarFoto(getToken(), {
        foto,
        loteId,
        latitud: posicion?.latitud,
        longitud: posicion?.longitud,
      });
      setResultado(r);
    } catch (e) {
      alertaError(e.message || "No se pudo analizar la foto");
    } finally {
      setAnalizando(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-3xl space-y-5"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-emerald-100 p-2.5">
          <ScanSearch className="h-6 w-6 text-emerald-700" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Detección de Sigatoka negra</h1>
          <p className="text-sm text-slate-500">Analiza una hoja y recibe la recomendación.</p>
        </div>
      </div>

      {puedeCrear && puedeVer && (
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          {[
            ["analizar", "Analizar"],
            ["historial", "Historial"],
          ].map(([clave, texto]) => (
            <button
              key={clave}
              type="button"
              onClick={() => setPestana(clave)}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                pestana === clave ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              {texto}
            </button>
          ))}
        </div>
      )}

      {pestana === "analizar" && puedeCrear && (
        <div className="space-y-4">
          {resultado ? (
            <ResultadoAnalisis resultado={resultado} onNuevo={nuevoAnalisis} />
          ) : (
            <>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Lote</label>
                <select
                  value={loteId}
                  onChange={(e) => setLoteId(e.target.value)}
                  disabled={analizando}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm"
                >
                  <option value="">Elige el lote de la foto</option>
                  {lotes.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <SelectorFoto
                vista={vista}
                onElegir={elegirFoto}
                onQuitar={quitarFoto}
                deshabilitado={analizando}
              />

              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={usarUbicacion}
                  onChange={(e) => setUsarUbicacion(e.target.checked)}
                  disabled={analizando}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
                Guardar la ubicación donde tomo la foto
              </label>

              <button
                type="button"
                onClick={analizar}
                disabled={analizando}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {analizando ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Analizando…
                  </>
                ) : (
                  "Analizar foto"
                )}
              </button>
            </>
          )}
        </div>
      )}

      {pestana === "historial" && puedeVer && <HistorialDetecciones lotes={lotes} />}
    </motion.div>
  );
}