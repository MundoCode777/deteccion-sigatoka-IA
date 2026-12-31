import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, FileDown, Loader2, MapPin } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { listarDetecciones, listarLotes } from "../api/detecciones";
import { alertaError, alertaOk } from "../utils/alertas";
import { agruparPorLote, exportarDeteccionesPdf, resumir } from "../utils/pdfDetecciones";

const LIMITE = 200; // máximo que acepta el backend por página
const CAMPO = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm";

const GRUPOS = [
  { clave: "Sana", clases: "border-emerald-200 bg-emerald-50 text-emerald-700", punto: "bg-emerald-500" },
  { clave: "Cirugía", clases: "border-amber-200 bg-amber-50 text-amber-700", punto: "bg-amber-500" },
  { clave: "Deshoje", clases: "border-red-200 bg-red-50 text-red-700", punto: "bg-red-500" },
  { clave: "No concluyente", clases: "border-slate-200 bg-slate-50 text-slate-600", punto: "bg-slate-400" },
];

// Convierte la fecha local (AAAA-MM-DD) al inicio o fin del día en ISO
const inicioDia = (f) => (f ? new Date(`${f}T00:00:00`).toISOString() : "");
const finDia = (f) => (f ? new Date(`${f}T23:59:59.999`).toISOString() : "");

/** Trae todas las detecciones que cumplen los filtros, página por página. */
async function traerTodas(token, filtros) {
  const todas = [];
  let pagina = 1;
  let total = Infinity;
  while (todas.length < total) {
    const r = await listarDetecciones(token, { ...filtros, pagina, limite: LIMITE });
    total = r.total ?? 0;
    todas.push(...(r.datos ?? []));
    if (!r.datos?.length) break;
    pagina += 1;
  }
  return todas;
}

export default function Exportar() {
  const { getToken } = useAuth();
  const tokenRef = useRef(getToken);
  tokenRef.current = getToken;

  const [lotes, setLotes] = useState([]);
  const [filtros, setFiltros] = useState({ lote_id: "", desde: "", hasta: "", incluirNoConcluyentes: false });
  const [detecciones, setDetecciones] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    listarLotes(tokenRef.current())
      .then(setLotes)
      .catch(() => setLotes([]));
  }, []);

  // Recarga la vista previa cada vez que cambian los filtros
  useEffect(() => {
    if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
      setError("La fecha 'desde' no puede ser mayor que 'hasta'");
      setDetecciones([]);
      return;
    }
    let activo = true;
    setCargando(true);
    setError("");
    traerTodas(tokenRef.current(), {
      lote_id: filtros.lote_id,
      desde: inicioDia(filtros.desde),
      hasta: finDia(filtros.hasta),
      concluyente: filtros.incluirNoConcluyentes ? "" : "true",
    })
      .then((d) => activo && setDetecciones(d))
      .catch((e) => activo && setError(e.message))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [filtros]);

  const grupos = useMemo(() => agruparPorLote(detecciones, lotes), [detecciones, lotes]);
  const general = useMemo(() => resumir(detecciones), [detecciones]);
  const loteNombre = lotes.find((l) => l.id === filtros.lote_id)?.nombre ?? "";

  const cambiar = (campo) => (e) =>
    setFiltros((f) => ({ ...f, [campo]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const descargar = async () => {
    if (!detecciones.length) return alertaError("No hay detecciones para exportar");
    setGenerando(true);
    try {
      // Pequeña pausa para que se vea el estado "Generando…"
      await new Promise((r) => setTimeout(r, 50));
      exportarDeteccionesPdf({
        grupos,
        filtros: {
          loteNombre,
          desde: filtros.desde,
          hasta: filtros.hasta,
          incluirNoConcluyentes: filtros.incluirNoConcluyentes,
        },
      });
      alertaOk("PDF descargado");
    } catch {
      alertaError("No se pudo generar el PDF");
    } finally {
      setGenerando(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-4xl space-y-5"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-emerald-100 p-2.5">
          <FileDown className="h-6 w-6 text-emerald-700" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Exportar detecciones</h1>
          <p className="text-sm text-slate-500">Descarga en PDF los análisis de cada lote de la finca.</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="space-y-4 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Lote</label>
            <select value={filtros.lote_id} onChange={cambiar("lote_id")} className={CAMPO}>
              <option value="">Todos los lotes</option>
              {lotes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nombre}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Desde</label>
            <input type="date" value={filtros.desde} onChange={cambiar("desde")} className={CAMPO} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Hasta</label>
            <input type="date" value={filtros.hasta} onChange={cambiar("hasta")} className={CAMPO} />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={filtros.incluirNoConcluyentes}
            onChange={cambiar("incluirNoConcluyentes")}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600"
          />
          Incluir análisis no concluyentes
        </label>

        <button
          type="button"
          onClick={descargar}
          disabled={generando || cargando || !detecciones.length}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {generando ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Generando PDF…
            </>
          ) : (
            <>
              <Download className="h-5 w-5" />
              Descargar PDF
              {!cargando && detecciones.length > 0 && ` (${detecciones.length} análisis)`}
            </>
          )}
        </button>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {/* Vista previa */}
      <div className="space-y-3">
        <h2 className="font-semibold text-emerald-950">Vista previa</h2>

        {cargando ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : (
          <>
            {detecciones.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl bg-gradient-to-br from-emerald-800 via-green-700 to-lime-600 p-4 text-white shadow-md"
              >
                <p className="text-sm text-white/80">
                  {grupos.length} {grupos.length === 1 ? "lote" : "lotes"} · {general.total} análisis
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {GRUPOS.filter((g) => g.clave !== "No concluyente" || filtros.incluirNoConcluyentes).map(
                    (g) => (
                      <div key={g.clave} className="rounded-xl bg-white/15 px-3 py-2">
                        <p className="text-xs text-white/80">{g.clave}</p>
                        <p className="text-xl font-bold text-yellow-300">{general[g.clave]}</p>
                      </div>
                    )
                  )}
                </div>
              </motion.div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <AnimatePresence>
                {grupos.map((g, i) => (
                  <TarjetaLote
                    key={g.id}
                    grupo={g}
                    indice={i}
                    mostrarNoConcluyentes={filtros.incluirNoConcluyentes}
                  />
                ))}
              </AnimatePresence>
            </div>

            {!detecciones.length && !error && (
              <p className="py-8 text-center text-sm text-slate-500">
                No hay detecciones con estos filtros.
              </p>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}

function TarjetaLote({ grupo, indice, mostrarNoConcluyentes }) {
  const { resumen } = grupo;
  const visibles = GRUPOS.filter((g) => g.clave !== "No concluyente" || mostrarNoConcluyentes);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ delay: Math.min(indice, 8) * 0.05 }}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="rounded-lg bg-emerald-100 p-1.5 text-emerald-700">
            <MapPin className="h-4 w-4" />
          </span>
          <p className="truncate font-semibold text-slate-900">{grupo.nombre}</p>
        </div>
        <span className="shrink-0 text-xs text-slate-500">
          {resumen.total} análisis
          {grupo.area_ha != null ? ` · ${Number(grupo.area_ha).toFixed(2)} ha` : ""}
        </span>
      </div>

      {/* Barra proporcional por grupo */}
      <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
        {visibles.map((g, i) =>
          resumen[g.clave] ? (
            <motion.div
              key={g.clave}
              initial={{ width: 0 }}
              animate={{ width: `${(resumen[g.clave] / resumen.total) * 100}%` }}
              transition={{ duration: 0.7, delay: 0.2 + i * 0.1 }}
              className={g.punto}
            />
          ) : null
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {visibles.map((g) => (
          <span key={g.clave} className={`rounded-full border px-2 py-0.5 text-xs font-medium ${g.clases}`}>
            {g.clave}: {resumen[g.clave]}
          </span>
        ))}
      </div>
    </motion.div>
  );
}
