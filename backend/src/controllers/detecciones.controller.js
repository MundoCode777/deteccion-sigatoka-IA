import * as bd from "../config/db.js";
import { IA_URL, CLAVE_IA, BUCKET_FOTOS } from "../config/ia.js";

const db = bd.supabase ?? bd.db ?? bd.default;

const EXTENSION = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const aNumero = (v, min, max) => {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

const fallo = (res, status, detail) => res.status(status).json({ detail });

/** Envía la foto al servicio de IA y devuelve su respuesta. */
async function analizarConIA(foto) {
  const form = new FormData();
  form.append(
    "foto",
    new Blob([foto.buffer], { type: foto.mimetype }),
    foto.originalname || "foto.jpg"
  );

  let respuesta;
  try {
    respuesta = await fetch(`${IA_URL}/analizar`, {
      method: "POST",
      headers: CLAVE_IA ? { "X-API-Key": CLAVE_IA } : {},
      body: form,
      signal: AbortSignal.timeout(60000),
    });
  } catch {
    const e = new Error("El servicio de IA no responde. Inicia python iniciar_servicio.py");
    e.status = 503;
    throw e;
  }

  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const e = new Error(datos.detail || "El servicio de IA no pudo analizar la foto");
    e.status = respuesta.status === 503 ? 503 : 502;
    throw e;
  }
  return datos;
}

/** Agrega enlaces temporales (1 hora) para ver las fotos privadas. */
async function agregarUrls(filas) {
  if (!filas.length) return filas;
  const { data } = await db.storage
    .from(BUCKET_FOTOS)
    .createSignedUrls(filas.map((f) => f.foto_path), 3600);
  const mapa = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return filas.map((f) => ({ ...f, foto_url: mapa.get(f.foto_path) ?? null }));
}

const COLUMNAS = "*, lotes(nombre), usuarios(nombre)";

export async function crear(req, res) {
  try {
    const foto = req.file;
    const loteId = String(req.body.lote_id ?? "").trim();

    if (!foto) return fallo(res, 400, "Falta la foto");
    if (!loteId) return fallo(res, 400, "Falta elegir el lote");

    const { data: lote, error: errLote } = await db
      .from("lotes")
      .select("id, nombre")
      .eq("id", loteId)
      .maybeSingle();
    if (errLote) return fallo(res, 400, "Lote no válido");
    if (!lote) return fallo(res, 404, "El lote no existe");

    // 1. Analiza con la IA (si falla, no se sube nada)
    const ia = await analizarConIA(foto);

    // 2. Sube la foto a Storage
    const ruta = `${loteId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${EXTENSION[foto.mimetype]}`;
    const { error: errSubida } = await db.storage
      .from(BUCKET_FOTOS)
      .upload(ruta, foto.buffer, { contentType: foto.mimetype });
    if (errSubida) return fallo(res, 500, "No se pudo guardar la foto");

    // 3. Guarda el análisis (también los no concluyentes)
    const { data, error } = await db
      .from("detecciones")
      .insert({
        lote_id: loteId,
        usuario_id: req.usuario?.id ?? req.user?.id ?? null,
        foto_path: ruta,
        nivel: ia.nivel,
        confianza: ia.confianza,
        concluyente: ia.concluyente,
        diagnostico: ia.diagnostico,
        tratamiento: ia.tratamiento,
        mensaje: ia.mensaje ?? null,
        video: ia.video || null,
        probabilidades: ia.probabilidades ?? null,
        version_modelo: ia.version_modelo ?? null,
        latitud: aNumero(req.body.latitud, -90, 90),
        longitud: aNumero(req.body.longitud, -180, 180),
      })
      .select(COLUMNAS)
      .single();

    if (error) {
      await db.storage.from(BUCKET_FOTOS).remove([ruta]);
      return fallo(res, 500, "No se pudo guardar el análisis");
    }

    const [conUrl] = await agregarUrls([data]);
    return res.status(201).json(conUrl);
  } catch (e) {
    return fallo(res, e.status || 500, e.message || "Error al analizar la foto");
  }
}

export async function listar(req, res) {
  try {
    const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 50, 1), 200);
    const pagina = Math.max(parseInt(req.query.pagina, 10) || 1, 1);
    const desde = (pagina - 1) * limite;

    let consulta = db
      .from("detecciones")
      .select(COLUMNAS, { count: "exact" })
      .order("creado_en", { ascending: false })
      .range(desde, desde + limite - 1);

    if (req.query.lote_id) consulta = consulta.eq("lote_id", req.query.lote_id);
    if (req.query.nivel !== undefined && req.query.nivel !== "")
      consulta = consulta.eq("nivel", Number(req.query.nivel));
    if (req.query.concluyente === "true") consulta = consulta.eq("concluyente", true);
    if (req.query.concluyente === "false") consulta = consulta.eq("concluyente", false);
    if (req.query.desde) consulta = consulta.gte("creado_en", req.query.desde);
    if (req.query.hasta) consulta = consulta.lte("creado_en", req.query.hasta);

    const { data, error, count } = await consulta;
    if (error) return fallo(res, 500, "No se pudo cargar el historial");

    return res.json({ total: count ?? 0, pagina, limite, datos: await agregarUrls(data ?? []) });
  } catch {
    return fallo(res, 500, "No se pudo cargar el historial");
  }
}

export async function obtener(req, res) {
  try {
    const { data, error } = await db
      .from("detecciones")
      .select(COLUMNAS)
      .eq("id", req.params.id)
      .maybeSingle();
    if (error) return fallo(res, 400, "Identificador no válido");
    if (!data) return fallo(res, 404, "Análisis no encontrado");

    const [conUrl] = await agregarUrls([data]);
    return res.json(conUrl);
  } catch {
    return fallo(res, 500, "No se pudo cargar el análisis");
  }
}

/** Cuántas fotos fallan (no concluyentes) y cuántas hay por nivel. */
export async function resumen(req, res) {
  try {
    let consulta = db.from("detecciones").select("nivel, concluyente").limit(100000);
    if (req.query.lote_id) consulta = consulta.eq("lote_id", req.query.lote_id);

    const { data, error } = await consulta;
    if (error) return fallo(res, 500, "No se pudo calcular el resumen");

    const porNivel = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    let noConcluyentes = 0;
    for (const fila of data) {
      if (fila.concluyente) porNivel[fila.nivel] += 1;
      else noConcluyentes += 1;
    }

    const total = data.length;
    return res.json({
      total,
      concluyentes: total - noConcluyentes,
      no_concluyentes: noConcluyentes,
      porcentaje_no_concluyentes: total ? Math.round((noConcluyentes / total) * 1000) / 10 : 0,
      por_nivel: porNivel,
    });
  } catch {
    return fallo(res, 500, "No se pudo calcular el resumen");
  }
}