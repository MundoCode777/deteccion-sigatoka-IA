import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ImageOff, Loader2, Syringe } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { obtenerTratamiento } from "../../api/tratamientos";
import { estiloNivel } from "../../utils/niveles";
import { TIPOS, estiloEstado, formatoFecha } from "./estados";
import EstadoBadge from "./EstadoBadge";
import FormSeguimiento from "./FormSeguimiento";
import Ventana from "./Ventana";

/** Detalle de un tratamiento con su línea de tiempo de seguimientos. */
export default function DetalleTratamiento({ tratamientoId, onCerrar, onCambio }) {
  const { getToken, tiene } = useAuth();
  const tokenRef = useRef(getToken);
  tokenRef.current = getToken;

  const [detalle, setDetalle] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!tratamientoId) return;
    let activo = true;
    setCargando(true);
    setError("");
    setDetalle(null);
    obtenerTratamiento(tokenRef.current(), tratamientoId)
      .then((d) => activo && setDetalle(d))
      .catch((e) => activo && setError(e.message))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [tratamientoId]);

  const alGuardar = (actualizado) => {
    setDetalle(actualizado);
    onCambio?.();
  };

  return (
    <Ventana
      abierta={!!tratamientoId}
      titulo="Detalle del tratamiento"
      subtitulo={detalle ? `${detalle.lote?.nombre ?? "Lote"} · ${TIPOS[detalle.tipo] ?? detalle.tipo}` : ""}
      onCerrar={onCerrar}
      ancho="sm:max-w-2xl"
    >
      {cargando && (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {detalle && (
        <div className="space-y-5">
          <Cabecera detalle={detalle} />

          <div>
            <h3 className="mb-3 font-semibold text-slate-900">Línea de tiempo</h3>
            <ol className="relative space-y-4 border-l-2 border-slate-200 pl-6">
              <li className="relative">
                <span className="absolute -left-[37px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 ring-4 ring-white">
                  <Syringe className="h-3.5 w-3.5 text-white" />
                </span>
                <p className="text-sm font-semibold text-slate-900">
                  Tratamiento aplicado: {TIPOS[detalle.tipo] ?? detalle.tipo}
                </p>
                <p className="text-xs text-slate-500">
                  {formatoFecha(detalle.fecha_aplicacion)} · {detalle.responsable}
                </p>
              </li>

              {detalle.seguimientos.map((s, i) => (
                <motion.li
                  key={s.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="relative"
                >
                  <span
                    className={`absolute -left-[35px] top-1 h-5 w-5 rounded-full ring-4 ring-white ${
                      estiloEstado(s.estado).punto
                    }`}
                  />
                  <div className="rounded-2xl border border-slate-200 bg-white p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <EstadoBadge estado={s.estado} />
                      <span className="text-xs text-slate-500">{formatoFecha(s.fecha)}</span>
                    </div>
                    {s.observaciones && (
                      <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{s.observaciones}</p>
                    )}
                    {s.deteccion && <Respaldo deteccion={s.deteccion} />}
                    {s.registrado_por && (
                      <p className="mt-2 text-xs text-slate-400">Registrado por {s.registrado_por}</p>
                    )}
                  </div>
                </motion.li>
              ))}
            </ol>

            {detalle.seguimientos.length === 0 && (
              <p className="mt-3 text-sm text-slate-500">Aún no hay seguimientos para este tratamiento.</p>
            )}
          </div>

          {tiene("tratamientos.registrar") && (
            <FormSeguimiento tratamiento={detalle} onGuardado={alGuardar} />
          )}
        </div>
      )}
    </Ventana>
  );
}

function Cabecera({ detalle }) {
  const d = detalle.deteccion;
  const nivel = d ? estiloNivel(d.nivel) : null;

  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      <a
        href={d?.foto_url || undefined}
        target="_blank"
        rel="noreferrer"
        className="flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 sm:h-32 sm:w-32"
      >
        {d?.foto_url ? (
          <img src={d.foto_url} alt="Hoja analizada" className="h-full w-full object-cover" />
        ) : (
          <ImageOff className="h-6 w-6 text-slate-400" />
        )}
      </a>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <EstadoBadge estado={detalle.ultimo_estado?.estado} />
          {d && (
            <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${nivel.fondo} ${nivel.borde} ${nivel.texto}`}>
              Nivel {d.nivel} · {d.tratamiento}
            </span>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          <Dato titulo="Tipo" valor={TIPOS[detalle.tipo] ?? detalle.tipo} />
          <Dato titulo="Producto" valor={detalle.producto || "—"} />
          <Dato titulo="Aplicado el" valor={formatoFecha(detalle.fecha_aplicacion)} />
          <Dato titulo="Responsable" valor={detalle.responsable} />
          {d && <Dato titulo="Análisis" valor={new Date(d.creado_en).toLocaleDateString("es-EC")} />}
          {detalle.registrado_por && <Dato titulo="Registrado por" valor={detalle.registrado_por} />}
        </dl>

        {detalle.observaciones && (
          <p className="whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
            {detalle.observaciones}
          </p>
        )}
      </div>
    </div>
  );
}

function Dato({ titulo, valor }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{titulo}</dt>
      <dd className="truncate font-medium text-slate-900">{valor}</dd>
    </div>
  );
}

function Respaldo({ deteccion }) {
  const e = deteccion.concluyente
    ? estiloNivel(deteccion.nivel)
    : { texto: "text-slate-600", fondo: "bg-slate-50", borde: "border-slate-200" };

  return (
    <a
      href={deteccion.foto_url || undefined}
      target="_blank"
      rel="noreferrer"
      className={`mt-2 flex items-center gap-2 rounded-xl border p-2 ${e.fondo} ${e.borde}`}
    >
      {deteccion.foto_url ? (
        <img src={deteccion.foto_url} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
      ) : (
        <ImageOff className="h-4 w-4 shrink-0 text-slate-400" />
      )}
      <span className={`text-xs font-medium ${e.texto}`}>
        Análisis del {new Date(deteccion.creado_en).toLocaleDateString("es-EC")} ·{" "}
        {deteccion.concluyente ? `Nivel ${deteccion.nivel}` : "No concluyente"} (
        {Number(deteccion.confianza).toFixed(1)}%)
      </span>
    </a>
  );
}
