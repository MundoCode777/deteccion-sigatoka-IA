import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ChevronRight, ClipboardCheck, ImageOff, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { listarLotes } from "../api/detecciones";
import { listarTratamientos, resumenTratamientos } from "../api/tratamientos";
import { estiloNivel } from "../utils/niveles";
import { TIPOS, formatoFecha } from "../components/tratamientos/estados";
import EstadoBadge from "../components/tratamientos/EstadoBadge";
import ResumenTratamientos from "../components/tratamientos/ResumenTratamientos";
import DetalleTratamiento from "../components/tratamientos/DetalleTratamiento";

const POR_PAGINA = 12;
const SELECT = "rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm";

export default function Tratamientos() {
  const { getToken } = useAuth();
  const tokenRef = useRef(getToken);
  tokenRef.current = getToken;

  const [lotes, setLotes] = useState([]);
  const [filtros, setFiltros] = useState({ lote_id: "", estado: "" });
  const [resumen, setResumen] = useState(null);
  const [filas, setFilas] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [abierto, setAbierto] = useState(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    listarLotes(tokenRef.current())
      .then(setLotes)
      .catch(() => setLotes([]));
  }, []);

  const cargar = useCallback(
    async (paginaNueva, reemplazar) => {
      setCargando(true);
      setError("");
      try {
        const r = await listarTratamientos(tokenRef.current(), {
          ...filtros,
          pagina: paginaNueva,
          limite: POR_PAGINA,
        });
        setTotal(r.total);
        setPagina(paginaNueva);
        setFilas((previas) => (reemplazar ? r.datos : [...previas, ...r.datos]));
      } catch (e) {
        setError(e.message);
      } finally {
        setCargando(false);
      }
    },
    [filtros]
  );

  useEffect(() => {
    cargar(1, true);
  }, [cargar, version]);

  useEffect(() => {
    resumenTratamientos(tokenRef.current(), { lote_id: filtros.lote_id })
      .then(setResumen)
      .catch(() => setResumen(null));
  }, [filtros.lote_id, version]);

  const cambiar = (campo) => (e) => setFiltros((f) => ({ ...f, [campo]: e.target.value }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-4xl space-y-5"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-emerald-100 p-2.5">
          <ClipboardCheck className="h-6 w-6 text-emerald-700" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tratamientos y seguimiento</h1>
          <p className="text-sm text-slate-500">Revisa cómo evolucionan las plantas tratadas.</p>
        </div>
      </div>

      <ResumenTratamientos
        resumen={resumen}
        activo={filtros.estado}
        onElegir={(estado) => setFiltros((f) => ({ ...f, estado }))}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <select value={filtros.lote_id} onChange={cambiar("lote_id")} className={SELECT}>
          <option value="">Todos los lotes</option>
          {lotes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nombre}
            </option>
          ))}
        </select>
        <select value={filtros.estado} onChange={cambiar("estado")} className={SELECT}>
          <option value="">Todos los estados</option>
          <option value="mejorando">Mejorando</option>
          <option value="estable">Estable</option>
          <option value="empeorando">Empeorando</option>
          <option value="sin_seguimiento">Sin seguimiento</option>
        </select>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="space-y-3">
        {filas.map((t, i) => (
          <FilaTratamiento key={t.id} t={t} indice={i} onAbrir={() => setAbierto(t.id)} />
        ))}

        {!cargando && filas.length === 0 && !error && (
          <p className="py-8 text-center text-sm text-slate-500">
            No hay tratamientos con estos filtros. Regístralos desde el historial de detecciones.
          </p>
        )}
      </div>

      {cargando && (
        <div className="flex justify-center py-4">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        </div>
      )}

      {!cargando && filas.length < total && (
        <button
          type="button"
          onClick={() => cargar(pagina + 1, false)}
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cargar más ({filas.length} de {total})
        </button>
      )}

      <DetalleTratamiento
        tratamientoId={abierto}
        onCerrar={() => setAbierto(null)}
        onCambio={() => setVersion((v) => v + 1)}
      />
    </motion.div>
  );
}

function FilaTratamiento({ t, indice, onAbrir }) {
  const d = t.deteccion;
  const nivel = d ? estiloNivel(d.nivel) : null;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(indice, 10) * 0.03 }}
      onClick={onAbrir}
      className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-emerald-300 hover:shadow-sm"
    >
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 sm:h-20 sm:w-20">
        {d?.foto_url ? (
          <img src={d.foto_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <ImageOff className="h-5 w-5 text-slate-400" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <EstadoBadge estado={t.ultimo_estado?.estado} />
          {d && (
            <span
              className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${nivel.fondo} ${nivel.borde} ${nivel.texto}`}
            >
              Nivel {d.nivel}
            </span>
          )}
        </div>
        <p className="mt-1 truncate text-sm font-medium text-slate-900">
          {TIPOS[t.tipo] ?? t.tipo}
          {t.producto ? ` · ${t.producto}` : ""} · {t.lote?.nombre ?? "Lote"}
        </p>
        <p className="truncate text-xs text-slate-500">
          Aplicado el {formatoFecha(t.fecha_aplicacion)} · {t.responsable}
        </p>
        {t.ultimo_estado && (
          <p className="text-xs text-slate-400">Último seguimiento: {formatoFecha(t.ultimo_estado.fecha)}</p>
        )}
      </div>

      <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
    </motion.button>
  );
}
