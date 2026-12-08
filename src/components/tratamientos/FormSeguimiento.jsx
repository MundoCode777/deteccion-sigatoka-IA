import { useEffect, useRef, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { agregarSeguimiento } from "../../api/tratamientos";
import { listarDetecciones } from "../../api/detecciones";
import { alertaError, alertaOk } from "../../utils/alertas";
import { estiloEstado, hoy } from "./estados";

const CAMPO = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm";
const OPCIONES = ["mejorando", "estable", "empeorando"];

const vacio = () => ({ estado: "", fecha: hoy(), observaciones: "", deteccion_id: "" });

/** Formulario "Agregar seguimiento" dentro del detalle de un tratamiento. */
export default function FormSeguimiento({ tratamiento, onGuardado }) {
  const { getToken, tiene } = useAuth();
  const tokenRef = useRef(getToken);
  tokenRef.current = getToken;

  const [datos, setDatos] = useState(vacio);
  const [analisis, setAnalisis] = useState([]);
  const [guardando, setGuardando] = useState(false);

  const loteId = tratamiento.lote?.id;
  const puedeVerAnalisis = tiene("detecciones.ver");

  // Análisis recientes del mismo lote, para respaldar el estado (opcional)
  useEffect(() => {
    if (!loteId || !puedeVerAnalisis) return;
    listarDetecciones(tokenRef.current(), { lote_id: loteId, concluyente: "true", limite: 30 })
      .then((r) => setAnalisis((r.datos ?? []).filter((d) => d.id !== tratamiento.deteccion_id)))
      .catch(() => setAnalisis([]));
  }, [loteId, puedeVerAnalisis, tratamiento.deteccion_id]);

  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));

  const guardar = async (e) => {
    e.preventDefault();
    if (!datos.estado) return alertaError("Elige cómo está la planta");
    if (!datos.fecha) return alertaError("Elige la fecha del seguimiento");
    if (datos.fecha < tratamiento.fecha_aplicacion) {
      return alertaError("La fecha no puede ser anterior a la aplicación del tratamiento");
    }

    setGuardando(true);
    try {
      const actualizado = await agregarSeguimiento(tokenRef.current(), tratamiento.id, {
        estado: datos.estado,
        fecha: datos.fecha,
        observaciones: datos.observaciones,
        deteccion_id: datos.deteccion_id || null,
      });
      alertaOk("Seguimiento agregado");
      setDatos(vacio());
      onGuardado?.(actualizado);
    } catch (err) {
      alertaError(err.message || "No se pudo guardar el seguimiento");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={guardar} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <h3 className="flex items-center gap-2 font-semibold text-slate-900">
        <Plus className="h-4 w-4 text-emerald-600" />
        Agregar seguimiento
      </h3>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">¿Cómo está la planta?</label>
        <div className="grid grid-cols-3 gap-2">
          {OPCIONES.map((estado) => {
            const e = estiloEstado(estado);
            const elegido = datos.estado === estado;
            return (
              <button
                key={estado}
                type="button"
                onClick={() => setDatos((d) => ({ ...d, estado }))}
                disabled={guardando}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-sm font-medium transition ${
                  elegido ? `${e.badge} ring-2 ring-offset-1 ring-current` : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${e.punto}`} />
                {e.texto}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Fecha</label>
          <input
            type="date"
            value={datos.fecha}
            onChange={cambiar("fecha")}
            disabled={guardando}
            min={tratamiento.fecha_aplicacion}
            max={hoy()}
            required
            className={CAMPO}
          />
        </div>

        {puedeVerAnalisis && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Análisis de respaldo <span className="font-normal text-slate-400">(opcional)</span>
            </label>
            <select
              value={datos.deteccion_id}
              onChange={cambiar("deteccion_id")}
              disabled={guardando}
              className={CAMPO}
            >
              <option value="">Sin análisis nuevo</option>
              {analisis.map((d) => (
                <option key={d.id} value={d.id}>
                  {new Date(d.creado_en).toLocaleDateString("es-EC")} · Nivel {d.nivel} (
                  {Number(d.confianza).toFixed(0)}%)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Observaciones <span className="font-normal text-slate-400">(opcional)</span>
        </label>
        <textarea
          value={datos.observaciones}
          onChange={cambiar("observaciones")}
          disabled={guardando}
          maxLength={1000}
          rows={3}
          placeholder="¿Qué se observó en la planta?"
          className={`${CAMPO} resize-none`}
        />
      </div>

      <button
        type="submit"
        disabled={guardando}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
      >
        {guardando ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Guardando…
          </>
        ) : (
          "Guardar seguimiento"
        )}
      </button>
    </form>
  );
}
