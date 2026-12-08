const API = process.env.REACT_APP_API_URL || "http://localhost:8000";

async function llamar(ruta, token, opciones = {}) {
  let resp;
  try {
    resp = await fetch(`${API}${ruta}`, {
      ...opciones,
      headers: { Authorization: `Bearer ${token}`, ...(opciones.headers || {}) },
    });
  } catch {
    throw new Error("No se pudo conectar con el servidor");
  }
  const datos = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(datos.detail || "Ocurrió un error en el servidor");
  return datos;
}

const conParametros = (filtros) => {
  const p = new URLSearchParams();
  Object.entries(filtros).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") p.append(k, v);
  });
  const texto = p.toString();
  return texto ? `?${texto}` : "";
};

export function listarLotes(token) {
  return llamar("/lotes", token).then((d) =>
    Array.isArray(d) ? d : d.datos ?? d.lotes ?? []
  );
}

export function analizarFoto(token, { foto, loteId, latitud, longitud }) {
  const form = new FormData();
  form.append("foto", foto);
  form.append("lote_id", loteId);
  if (latitud != null) form.append("latitud", latitud);
  if (longitud != null) form.append("longitud", longitud);
  return llamar("/detecciones", token, { method: "POST", body: form });
}

export function listarDetecciones(token, filtros = {}) {
  return llamar(`/detecciones${conParametros(filtros)}`, token);
}

export function resumenDetecciones(token, loteId) {
  return llamar(`/detecciones/resumen${conParametros({ lote_id: loteId })}`, token);
}