import * as bd from "../config/db.js";

const db = bd.supabase ?? bd.db ?? bd.default;

/** Lo llama el programa de IA (ia/) al terminar cada entrenamiento. */
export async function registrar(req, res) {
  try {
    const { version, activa, ...resto } = req.body ?? {};

    if (typeof version !== "string" || !version.trim()) {
      return res.status(400).json({ detail: "Falta la versión" });
    }

    const { data, error } = await db
      .from("entrenamientos")
      .upsert(
        { version: version.trim(), activa: Boolean(activa), datos: resto },
        { onConflict: "version" }
      )
      .select()
      .single();

    if (error) return res.status(500).json({ detail: "No se pudo registrar el entrenamiento" });

    if (data.activa) {
      await db.from("entrenamientos").update({ activa: false }).neq("version", data.version);
    }

    return res.status(201).json(data);
  } catch {
    return res.status(500).json({ detail: "No se pudo registrar el entrenamiento" });
  }
}

export async function listar(req, res) {
  try {
    const { data, error } = await db
      .from("entrenamientos")
      .select("*")
      .order("creado_en", { ascending: false });
    if (error) return res.status(500).json({ detail: "No se pudo cargar los entrenamientos" });
    return res.json(data);
  } catch {
    return res.status(500).json({ detail: "No se pudo cargar los entrenamientos" });
  }
}