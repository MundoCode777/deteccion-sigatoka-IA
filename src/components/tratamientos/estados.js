/** Colores y textos de cada estado de seguimiento. */
export const ESTADOS = {
  mejorando: {
    texto: "Mejorando",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    punto: "bg-emerald-500",
    tarjeta: "border-emerald-200 bg-emerald-50",
    valor: "text-emerald-700",
  },
  estable: {
    texto: "Estable",
    badge: "border-yellow-200 bg-yellow-50 text-yellow-700",
    punto: "bg-yellow-400",
    tarjeta: "border-yellow-200 bg-yellow-50",
    valor: "text-yellow-700",
  },
  empeorando: {
    texto: "Empeorando",
    badge: "border-red-200 bg-red-50 text-red-700",
    punto: "bg-red-500",
    tarjeta: "border-red-200 bg-red-50",
    valor: "text-red-700",
  },
  sin_seguimiento: {
    texto: "Sin seguimiento",
    badge: "border-slate-200 bg-slate-100 text-slate-600",
    punto: "bg-slate-400",
    tarjeta: "border-slate-200 bg-slate-50",
    valor: "text-slate-700",
  },
};

export const estiloEstado = (estado) => ESTADOS[estado] ?? ESTADOS.sin_seguimiento;

export const TIPOS = { cirugia: "Cirugía", deshoje: "Deshoje", otro: "Otro" };

const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

/** Tipo sugerido según la recomendación del análisis ("Cirugía", "Deshoje"…). */
export function sugerirTipo(recomendacion) {
  const n = normalizar(recomendacion);
  if (n.startsWith("cirugia")) return "cirugia";
  if (n.startsWith("deshoje")) return "deshoje";
  return "otro";
}

/** Solo los análisis concluyentes con Cirugía o Deshoje llevan tratamiento. */
export const requiereTratamiento = (deteccion) =>
  !!deteccion?.concluyente && sugerirTipo(deteccion.tratamiento) !== "otro";

/** Fecha de hoy en formato AAAA-MM-DD (hora local). */
export const hoy = () => new Date().toLocaleDateString("en-CA");

/** "2026-12-08" -> "08 dic 2026" sin desfases de zona horaria. */
export function formatoFecha(texto) {
  if (!texto) return "";
  const [a, m, d] = String(texto).slice(0, 10).split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-EC", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
