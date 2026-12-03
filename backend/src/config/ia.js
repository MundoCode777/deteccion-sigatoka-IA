import "dotenv/config";

export const IA_URL = (process.env.IA_URL || "http://127.0.0.1:5000").replace(/\/$/, "");
export const CLAVE_IA = process.env.CLAVE_IA || "";
export const BUCKET_FOTOS = "detecciones";