import { motion } from "framer-motion";
import { estiloEstado } from "./estados";

const ORDEN = ["mejorando", "estable", "empeorando", "sin_seguimiento"];

/** Tarjetas con cuántos tratamientos hay por último estado. Al tocar una, filtra la lista. */
export default function ResumenTratamientos({ resumen, activo, onElegir }) {
  if (!resumen) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-500">
        {resumen.total} {resumen.total === 1 ? "tratamiento registrado" : "tratamientos registrados"}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ORDEN.map((estado, i) => {
          const e = estiloEstado(estado);
          const seleccionado = activo === estado;
          return (
            <motion.button
              key={estado}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => onElegir?.(seleccionado ? "" : estado)}
              className={`rounded-2xl border p-3 text-left transition ${e.tarjeta} ${
                seleccionado ? "ring-2 ring-emerald-500 ring-offset-1" : "hover:shadow-sm"
              }`}
            >
              <span className="flex items-center gap-1.5 text-xs text-slate-600">
                <span className={`h-2 w-2 rounded-full ${e.punto}`} />
                {e.texto}
              </span>
              <span className={`mt-1 block text-2xl font-bold ${e.valor}`}>{resumen[estado] ?? 0}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
