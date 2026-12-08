import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { registrarTratamiento } from "../../api/tratamientos";
import { alertaError, alertaOk } from "../../utils/alertas";
import { estiloNivel } from "../../utils/niveles";
import { TIPOS, hoy, sugerirTipo } from "./estados";
import Ventana from "./Ventana";

const CAMPO = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm";

const datosIniciales = (deteccion, nombre) => ({
  tipo: sugerirTipo(deteccion?.tratamiento),
  producto: "",
  fecha_aplicacion: hoy(),
  responsable: nombre ?? "",
  observaciones: "",
});

/**
 * Formulario para registrar el tratamiento aplicado a un análisis.
 * Se abre cuando `deteccion` tiene valor y se cierra con onCerrar.
 */
export default function FormTratamiento({ deteccion, onCerrar, onGuardado }) {
  const { usuario, getToken } = useAuth();
  // Se conserva el último análisis para que la ventana no quede vacía al cerrarse
  const [actual, setActual] = useState(deteccion);
  const [datos, setDatos] = useState(() => datosIniciales(deteccion, usuario?.nombre));
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (deteccion) {
      setActual(deteccion);
      setDatos(datosIniciales(deteccion, usuario?.nombre));
    }
  }, [deteccion, usuario?.nombre]);

  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));
  const cerrar = () => !guardando && onCerrar();
  const sugerido = sugerirTipo(actual?.tratamiento);
  const nivel = actual ? estiloNivel(actual.nivel) : null;

  const guardar = async (e) => {
    e.preventDefault();
    if (!datos.fecha_aplicacion) return alertaError("Elige la fecha de aplicación");
    if (datos.responsable.trim().length < 2) return alertaError("Escribe el nombre del responsable");

    setGuardando(true);
    try {
      const tratamiento = await registrarTratamiento(getToken(), {
        deteccion_id: actual.id,
        ...datos,
      });
      alertaOk("Tratamiento registrado", "Puedes darle seguimiento en Tratamientos");
      onGuardado?.(tratamiento);
      onCerrar();
    } catch (err) {
      alertaError(err.message || "No se pudo registrar el tratamiento");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Ventana
      abierta={!!deteccion}
      titulo="Registrar tratamiento"
      subtitulo="Anota lo que se aplicó a la planta analizada"
      onCerrar={cerrar}
    >
      {actual && (
        <form onSubmit={guardar} className="space-y-4">
          <div className={`flex items-center gap-3 rounded-2xl border p-3 ${nivel.fondo} ${nivel.borde}`}>
            {actual.foto_url && (
              <img src={actual.foto_url} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
            )}
            <div className="min-w-0 text-sm">
              <p className={`font-semibold ${nivel.texto}`}>
                Nivel {actual.nivel} · Recomendación: {actual.tratamiento}
              </p>
              <p className="truncate text-slate-600">
                {actual.lotes?.nombre ?? "Lote"} · {new Date(actual.creado_en).toLocaleDateString("es-EC")}
              </p>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Tipo de tratamiento</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(TIPOS).map(([clave, texto]) => (
                <button
                  key={clave}
                  type="button"
                  onClick={() => setDatos((d) => ({ ...d, tipo: clave }))}
                  disabled={guardando}
                  className={`relative rounded-xl border px-2 py-2.5 text-sm font-medium transition ${
                    datos.tipo === clave
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {texto}
                  {clave === sugerido && (
                    <span
                      className={`mt-0.5 block text-[10px] font-normal ${
                        datos.tipo === clave ? "text-emerald-100" : "text-emerald-600"
                      }`}
                    >
                      Sugerido
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Producto <span className="font-normal text-slate-400">(opcional)</span>
            </label>
            <input
              type="text"
              value={datos.producto}
              onChange={cambiar("producto")}
              disabled={guardando}
              maxLength={120}
              placeholder="Ej.: fungicida, aceite agrícola"
              className={CAMPO}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Fecha de aplicación</label>
              <input
                type="date"
                value={datos.fecha_aplicacion}
                onChange={cambiar("fecha_aplicacion")}
                disabled={guardando}
                max={hoy()}
                required
                className={CAMPO}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Responsable</label>
              <input
                type="text"
                value={datos.responsable}
                onChange={cambiar("responsable")}
                disabled={guardando}
                maxLength={80}
                required
                placeholder="¿Quién aplicó el tratamiento?"
                className={CAMPO}
              />
            </div>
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
              placeholder="Detalles de la aplicación, dosis, hojas retiradas…"
              className={`${CAMPO} resize-none`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={cerrar}
              disabled={guardando}
              className="rounded-xl border border-slate-300 bg-white py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {guardando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando…
                </>
              ) : (
                "Guardar"
              )}
            </button>
          </div>
        </form>
      )}
    </Ventana>
  );
}
