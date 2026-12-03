import crypto from "node:crypto";
import { CLAVE_IA } from "../config/ia.js";

/** Protege las rutas que solo debe llamar el programa de IA (ia/). */
export function requiereClaveIA(req, res, next) {
  const enviada = Buffer.from(String(req.get("x-api-key") ?? ""));
  const esperada = Buffer.from(CLAVE_IA);

  if (
    !CLAVE_IA ||
    enviada.length !== esperada.length ||
    !crypto.timingSafeEqual(enviada, esperada)
  ) {
    return res.status(401).json({ detail: "Clave de IA no válida" });
  }
  next();
}