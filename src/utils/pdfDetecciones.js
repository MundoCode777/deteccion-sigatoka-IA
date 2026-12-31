import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { estiloNivel } from "./niveles";

// Colores de la app en RGB
const VERDE_OSCURO = [6, 78, 59]; // emerald-900
const VERDE = [4, 120, 87]; // emerald-700
const AMARILLO = [253, 224, 71]; // yellow-300
const GRIS = [100, 116, 139]; // slate-500
const GRIS_CLARO = [241, 245, 249]; // slate-100

const COLORES_GRUPO = {
  Sana: { fondo: [209, 250, 229], texto: [4, 120, 87] },
  "Cirugía": { fondo: [254, 243, 199], texto: [180, 83, 9] },
  Deshoje: { fondo: [254, 226, 226], texto: [185, 28, 28] },
  "No concluyente": { fondo: [241, 245, 249], texto: [71, 85, 105] },
};

/** Grupo de una detección: Sana, Cirugía, Deshoje o No concluyente. */
export const grupoDeteccion = (d) => (d.concluyente ? estiloNivel(d.nivel).grupo : "No concluyente");

/** Cuenta análisis por grupo y por nivel. */
export function resumir(detecciones) {
  const r = {
    total: detecciones.length,
    Sana: 0,
    "Cirugía": 0,
    Deshoje: 0,
    "No concluyente": 0,
    porNivel: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
  };
  for (const d of detecciones) {
    r[grupoDeteccion(d)] += 1;
    if (d.concluyente) r.porNivel[d.nivel] = (r.porNivel[d.nivel] ?? 0) + 1;
  }
  return r;
}

/** Agrupa las detecciones por lote, ordenadas por nombre del lote. */
export function agruparPorLote(detecciones, lotes = []) {
  const infoLote = new Map(lotes.map((l) => [l.id, l]));
  const grupos = new Map();

  for (const d of detecciones) {
    if (!grupos.has(d.lote_id)) {
      const l = infoLote.get(d.lote_id);
      grupos.set(d.lote_id, {
        id: d.lote_id,
        nombre: l?.nombre ?? d.lotes?.nombre ?? "Lote sin nombre",
        area_ha: l?.area_ha ?? null,
        detecciones: [],
      });
    }
    grupos.get(d.lote_id).detecciones.push(d);
  }

  return [...grupos.values()]
    .map((g) => ({ ...g, resumen: resumir(g.detecciones) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

const fechaHora = (iso) =>
  new Date(iso).toLocaleString("es-EC", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const fechaCorta = (texto) => {
  if (!texto) return "";
  const [a, m, d] = texto.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-EC");
};

const textoPeriodo = ({ desde, hasta }) => {
  if (desde && hasta) return `del ${fechaCorta(desde)} al ${fechaCorta(hasta)}`;
  if (desde) return `desde el ${fechaCorta(desde)}`;
  if (hasta) return `hasta el ${fechaCorta(hasta)}`;
  return "todo el historial";
};

const nombreArchivo = (texto) =>
  texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();

function encabezado(doc, ancho) {
  doc.setFillColor(...VERDE_OSCURO);
  doc.rect(0, 0, ancho, 30, "F");
  doc.setFillColor(...AMARILLO);
  doc.rect(0, 30, ancho, 1.5, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("Hacienda San Luis", 14, 14);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("Informe de detecciones de Sigatoka negra", 14, 22);

  doc.setFontSize(8.5);
  doc.text(`Generado: ${new Date().toLocaleString("es-EC")}`, ancho - 14, 14, { align: "right" });
}

function piesDePagina(doc, ancho, alto) {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, alto - 12, ancho - 14, alto - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...GRIS);
    doc.text("Sistema de detección de Sigatoka negra", 14, alto - 7);
    doc.text(`Página ${i} de ${total}`, ancho - 14, alto - 7, { align: "right" });
  }
}

/** Tabla pequeña de conteo por grupo. */
function tablaResumen(doc, y, resumen) {
  const grupos = ["Sana", "Cirugía", "Deshoje", "No concluyente"];
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [["Total", ...grupos]],
    body: [
      [
        String(resumen.total),
        ...grupos.map((g) => {
          const pct = resumen.total ? Math.round((resumen[g] / resumen.total) * 100) : 0;
          return `${resumen[g]} (${pct}%)`;
        }),
      ],
    ],
    theme: "grid",
    styles: { fontSize: 9, halign: "center", cellPadding: 2.2, lineColor: [226, 232, 240] },
    headStyles: { fillColor: VERDE, textColor: 255, fontStyle: "bold" },
    didParseCell: (data) => {
      if (data.section === "body" && data.column.index > 0) {
        const c = COLORES_GRUPO[grupos[data.column.index - 1]];
        data.cell.styles.fillColor = c.fondo;
        data.cell.styles.textColor = c.texto;
        data.cell.styles.fontStyle = "bold";
      }
    },
  });
  return doc.lastAutoTable.finalY;
}

/**
 * Genera y descarga el PDF de detecciones agrupadas por lote.
 * filtros: { loteNombre, desde, hasta, incluirNoConcluyentes }
 */
export function exportarDeteccionesPdf({ grupos, filtros }) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const ancho = doc.internal.pageSize.getWidth();
  const alto = doc.internal.pageSize.getHeight();
  const todas = grupos.flatMap((g) => g.detecciones);

  encabezado(doc, ancho);

  // Filtros usados
  let y = 40;
  doc.setTextColor(30, 41, 59);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Filtros del informe", 14, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...GRIS);
  y += 5.5;
  doc.text(`Lote: ${filtros.loteNombre || "Todos los lotes"}`, 14, y);
  y += 4.8;
  doc.text(`Periodo: ${textoPeriodo(filtros)}`, 14, y);
  y += 4.8;
  doc.text(
    `Análisis no concluyentes: ${filtros.incluirNoConcluyentes ? "incluidos" : "excluidos"}`,
    14,
    y
  );

  // Resumen general
  y += 9;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...VERDE_OSCURO);
  doc.text(`Resumen general · ${grupos.length} ${grupos.length === 1 ? "lote" : "lotes"}`, 14, y);
  y = tablaResumen(doc, y + 3, resumir(todas)) + 10;

  if (!todas.length) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...GRIS);
    doc.text("No hay detecciones con los filtros elegidos.", 14, y);
  }

  // Una sección por lote
  for (const g of grupos) {
    if (y > alto - 60) {
      doc.addPage();
      y = 20;
    }

    doc.setFillColor(...GRIS_CLARO);
    doc.roundedRect(14, y - 5.5, ancho - 28, 9, 1.5, 1.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(...VERDE_OSCURO);
    doc.text(g.nombre, 17, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...GRIS);
    const extra = [
      `${g.resumen.total} análisis`,
      g.area_ha != null ? `${Number(g.area_ha).toFixed(2)} ha` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    doc.text(extra, ancho - 17, y, { align: "right" });

    y = tablaResumen(doc, y + 6, g.resumen) + 3;

    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14, top: 18, bottom: 18 },
      head: [["Fecha", "Nivel", "Resultado", "Confianza", "Registrado por", "Ubicación"]],
      body: g.detecciones.map((d) => [
        fechaHora(d.creado_en),
        d.concluyente ? String(d.nivel) : "—",
        d.concluyente ? d.tratamiento || grupoDeteccion(d) : "No concluyente",
        `${Number(d.confianza).toFixed(1)}%`,
        d.usuarios?.nombre ?? "—",
        d.latitud != null && d.longitud != null
          ? `${Number(d.latitud).toFixed(5)}, ${Number(d.longitud).toFixed(5)}`
          : "—",
      ]),
      theme: "striped",
      styles: { fontSize: 8.5, cellPadding: 2, valign: "middle" },
      headStyles: { fillColor: VERDE_OSCURO, textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 32 },
        1: { cellWidth: 14, halign: "center", fontStyle: "bold" },
        3: { cellWidth: 20, halign: "right" },
        5: { cellWidth: 38 },
      },
      didParseCell: (data) => {
        if (data.section === "body" && (data.column.index === 1 || data.column.index === 2)) {
          const c = COLORES_GRUPO[grupoDeteccion(g.detecciones[data.row.index])];
          data.cell.styles.fillColor = c.fondo;
          data.cell.styles.textColor = c.texto;
        }
      },
    });

    y = doc.lastAutoTable.finalY + 12;
  }

  piesDePagina(doc, ancho, alto);

  const hoy = new Date().toLocaleDateString("en-CA");
  const lote = nombreArchivo(filtros.loteNombre || "todos_los_lotes");
  doc.save(`detecciones_${lote}_${hoy}.pdf`);
}
