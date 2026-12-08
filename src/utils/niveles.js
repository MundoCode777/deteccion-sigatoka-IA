/** Colores y grupo de tratamiento según el nivel (0-6). */
export function estiloNivel(nivel) {
  if (nivel <= 1) {
    return {
      grupo: "Sana",
      texto: "text-emerald-700",
      fondo: "bg-emerald-50",
      borde: "border-emerald-200",
      barra: "bg-emerald-500",
    };
  }
  if (nivel <= 4) {
    return {
      grupo: "Cirugía",
      texto: "text-amber-700",
      fondo: "bg-amber-50",
      borde: "border-amber-200",
      barra: "bg-amber-500",
    };
  }
  return {
    grupo: "Deshoje",
    texto: "text-red-700",
    fondo: "bg-red-50",
    borde: "border-red-200",
    barra: "bg-red-500",
  };
}