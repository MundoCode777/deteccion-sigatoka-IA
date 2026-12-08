import { estiloEstado } from "./estados";

export default function EstadoBadge({ estado, className = "" }) {
  const e = estiloEstado(estado);
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${e.badge} ${className}`}
    >
      <span className={`h-2 w-2 rounded-full ${e.punto}`} />
      {e.texto}
    </span>
  );
}
