import { api } from "./client";

const conParametros = (filtros = {}) => {
  const p = new URLSearchParams();
  Object.entries(filtros).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") p.append(k, v);
  });
  const texto = p.toString();
  return texto ? `?${texto}` : "";
};

export function registrarTratamiento(token, datos) {
  return api("/tratamientos", { method: "POST", body: datos, token });
}

export function listarTratamientos(token, filtros = {}) {
  return api(`/tratamientos${conParametros(filtros)}`, { token });
}

export function resumenTratamientos(token, filtros = {}) {
  return api(`/tratamientos/resumen${conParametros(filtros)}`, { token });
}

export function obtenerTratamiento(token, id) {
  return api(`/tratamientos/${encodeURIComponent(id)}`, { token });
}

export function agregarSeguimiento(token, id, datos) {
  return api(`/tratamientos/${encodeURIComponent(id)}/seguimientos`, {
    method: "POST",
    body: datos,
    token,
  });
}
