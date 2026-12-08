import { useCallback, useEffect, useRef, useState } from "react";
import { ClipboardCheck, ImageOff, Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { listarDetecciones, resumenDetecciones } from "../../api/detecciones";
import { estiloNivel } from "../../utils/niveles";
import { requiereTratamiento } from "../tratamientos/estados";
import FormTratamiento from "../tratamientos/FormTratamiento";

const POR_PAGINA = 12;

export default function HistorialDetecciones({ lotes }) {
  const { getToken, tiene } = useAuth();
  const tokenRef = useRef(getToken);
  tokenRef.current = getToken;
  const puedeTratar = tiene("tratamientos.registrar");
  const [paraTratar, setParaTratar] = useState(null);

  const [filtros, setFiltros] = useState({ lote_id: "", concluyente: "" });
  const [resumen, setResumen] = useState(null);
  const [filas, setFilas] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const cargar = useCallback(
    async (paginaNueva, reemplazar) => {
      setCargando(true);
      setError("");
      try {
        const r = await listarDetecciones(tokenRef.current(), {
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
  }, [cargar]);

  useEffect(() => {
    resumenDetecciones(tokenRef.current(), filtros.lote_id)
      .then(setResumen)
      .catch(() => setResumen(null));
  }, [filtros.lote_id]);

  const cambiar = (campo) => (e) => setFiltros((f) => ({ ...f, [campo]: e.target.value }));

  return (
    <div className="space-y-5">
      {resumen && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <Tarjeta titulo="Análisis" valor={resumen.total} />
            <Tarjeta titulo="Concluyentes" valor={resumen.concluyentes} />
            <Tarjeta
              titulo="No concluyentes"
              valor={`${resumen.no_concluyentes} (${resumen.porcentaje_no_concluyentes}%)`}
              alerta={resumen.porcentaje_no_concluyentes > 40}
            />
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Object.entries(resumen.por_nivel).map(([nivel, cantidad]) => {
              const e = estiloNivel(Number(nivel));
              return (
                <div
                  key={nivel}
                  className={`rounded-lg border p-2 text-center ${e.fondo} ${e.borde}`}
                >
                  <p className="text-[10px] text-slate-500">Nivel {nivel}</p>
                  <p className={`text-lg font-bold ${e.texto}`}>{cantidad}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <select
          value={filtros.lote_id}
          onChange={cambiar("lote_id")}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
        >
          <option value="">Todos los lotes</option>
          {lotes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nombre}
            </option>
          ))}
        </select>
        <select
          value={filtros.concluyente}
          onChange={cambiar("concluyente")}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
        >
          <option value="">Todos los resultados</option>
          <option value="true">Solo concluyentes</option>
          <option value="false">Solo no concluyentes</option>
        </select>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="space-y-3">
        {filas.map((d) => {
          const e = d.concluyente
            ? estiloNivel(d.nivel)
            : { texto: "text-slate-600", fondo: "bg-slate-50", borde: "border-slate-200" };
          return (
            <div
              key={d.id}
              className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3"
            >
              <a
                href={d.foto_url || undefined}
                target="_blank"
                rel="noreferrer"
                className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100"
              >
                {d.foto_url ? (
                  <img src={d.foto_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <ImageOff className="h-5 w-5 text-slate-400" />
                )}
              </a>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${e.fondo} ${e.borde} ${e.texto}`}
                  >
                    {d.concluyente ? `Nivel ${d.nivel}` : "No concluyente"}
                  </span>
                  <span className="text-xs text-slate-500">
                    {Number(d.confianza).toFixed(1)}%
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-medium text-slate-900">
                  {d.tratamiento} · {d.lotes?.nombre ?? "Lote"}
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(d.creado_en).toLocaleString("es-EC")}
                  {d.usuarios?.nombre ? ` · ${d.usuarios.nombre}` : ""}
                </p>
                {puedeTratar && requiereTratamiento(d) && (
                  <button
                    type="button"
                    onClick={() => setParaTratar(d)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    Registrar tratamiento
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {!cargando && filas.length === 0 && !error && (
          <p className="py-8 text-center text-sm text-slate-500">Aún no hay análisis guardados.</p>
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

      <FormTratamiento deteccion={paraTratar} onCerrar={() => setParaTratar(null)} />
    </div>
  );
}

function Tarjeta({ titulo, valor, alerta }) {
  return (
    <div
      className={`rounded-2xl border p-3 ${
        alerta ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white"
      }`}
    >
      <p className="text-xs text-slate-500">{titulo}</p>
      <p className="text-lg font-bold text-slate-900">{valor}</p>
    </div>
  );
}