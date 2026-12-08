import { supabase } from "../config/db.js";
import { BUCKET_FOTOS } from "../config/ia.js";
import { esUuid, q } from "../utils/consulta.js";
import { HttpError, asyncHandler } from "../utils/httpError.js";

const ESTADOS = ["mejorando", "estable", "empeorando"];
const FILTRO_ESTADOS = [...ESTADOS, "sin_seguimiento"];
const ES_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const BLOQUE = 150; // ids por consulta, para no hacer URLs demasiado largas

const CAMPOS_DETECCION =
  "id, lote_id, nivel, confianza, concluyente, tratamiento, foto_path, creado_en, lotes(id, nombre)";

const CAMPOS = `id, deteccion_id, tipo, producto, fecha_aplicacion, responsable, observaciones, creado_en, registrador:usuarios!registrado_por(nombre), detecciones(${CAMPOS_DETECCION})`;

const CAMPOS_SEGUIMIENTO =
  "id, tratamiento_id, estado, observaciones, deteccion_id, fecha, creado_en, registrador:usuarios!registrado_por(nombre)";

// ---------- Utilidades ----------

// Fecha de hoy en Ecuador (AAAA-MM-DD)
const hoyLocal = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });

const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

// Solo Cirugía o Deshoje requieren tratamiento
const requiereTratamiento = (recomendacion) =>
  ["cirugia", "deshoje"].some((p) => normalizar(recomendacion).startsWith(p));

const enTrozos = (lista, tamano) => {
  const trozos = [];
  for (let i = 0; i < lista.length; i += tamano) trozos.push(lista.slice(i, i + tamano));
  return trozos;
};

/** Enlaces temporales (1 hora) para ver las fotos privadas. Devuelve Map(path -> url). */
async function urlsFirmadas(rutas) {
  const unicas = [...new Set(rutas.filter(Boolean))];
  if (!unicas.length) return new Map();
  const { data } = await supabase.storage.from(BUCKET_FOTOS).createSignedUrls(unicas, 3600);
  return new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
}

/** Último seguimiento de cada tratamiento. Devuelve Map(tratamiento_id -> { estado, fecha }). */
async function ultimosEstados(ids) {
  const mapa = new Map();
  for (const trozo of enTrozos(ids, BLOQUE)) {
    const filas = await q(
      supabase
        .from("seguimientos")
        .select("tratamiento_id, estado, fecha, creado_en")
        .in("tratamiento_id", trozo)
        .order("fecha", { ascending: false })
        .order("creado_en", { ascending: false })
    );
    for (const f of filas) {
      if (!mapa.has(f.tratamiento_id)) mapa.set(f.tratamiento_id, { estado: f.estado, fecha: f.fecha });
    }
  }
  return mapa;
}

const aDeteccionOut = (d, urls) =>
  d
    ? {
        id: d.id,
        nivel: d.nivel,
        confianza: d.confianza,
        concluyente: d.concluyente,
        tratamiento: d.tratamiento,
        creado_en: d.creado_en,
        foto_url: urls.get(d.foto_path) ?? null,
      }
    : null;

const aTratamientoOut = (t, urls, ultimo) => ({
  id: t.id,
  deteccion_id: t.deteccion_id,
  tipo: t.tipo,
  producto: t.producto ?? null,
  fecha_aplicacion: t.fecha_aplicacion,
  responsable: t.responsable,
  observaciones: t.observaciones ?? null,
  creado_en: t.creado_en,
  registrado_por: t.registrador?.nombre ?? null,
  lote: t.detecciones?.lotes ?? null,
  deteccion: aDeteccionOut(t.detecciones, urls),
  ultimo_estado: ultimo ?? null,
});

/** Lee y valida los filtros comunes (lote, desde, hasta). */
function leerFiltros(query) {
  const loteId = query.lote_id ? String(query.lote_id) : "";
  const desde = query.desde ? String(query.desde).slice(0, 10) : "";
  const hasta = query.hasta ? String(query.hasta).slice(0, 10) : "";

  if (loteId && !esUuid(loteId)) throw new HttpError(400, "Lote no válido");
  if (desde && !ES_FECHA.test(desde)) throw new HttpError(400, "La fecha 'desde' no es válida");
  if (hasta && !ES_FECHA.test(hasta)) throw new HttpError(400, "La fecha 'hasta' no es válida");

  return { loteId, desde, hasta };
}

/** Ids de tratamientos que cumplen los filtros, del más reciente al más antiguo. */
async function idsFiltrados({ loteId, desde, hasta }) {
  let consulta = supabase
    .from("tratamientos")
    .select(loteId ? "id, detecciones!inner(lote_id)" : "id")
    .order("fecha_aplicacion", { ascending: false })
    .order("creado_en", { ascending: false })
    .limit(10000);

  if (loteId) consulta = consulta.eq("detecciones.lote_id", loteId);
  if (desde) consulta = consulta.gte("fecha_aplicacion", desde);
  if (hasta) consulta = consulta.lte("fecha_aplicacion", hasta);

  const filas = await q(consulta);
  return filas.map((f) => f.id);
}

/** Tratamiento completo con su línea de tiempo de seguimientos. */
async function cargarDetalle(id) {
  const t = await q(supabase.from("tratamientos").select(CAMPOS).eq("id", id).maybeSingle());
  if (!t) throw new HttpError(404, "Tratamiento no encontrado");

  const seguimientos = await q(
    supabase
      .from("seguimientos")
      .select(CAMPOS_SEGUIMIENTO)
      .eq("tratamiento_id", id)
      .order("fecha", { ascending: true })
      .order("creado_en", { ascending: true })
  );

  // Análisis que respaldan cada seguimiento
  const idsDeteccion = [...new Set(seguimientos.map((s) => s.deteccion_id).filter(Boolean))];
  const respaldos = idsDeteccion.length
    ? await q(
        supabase
          .from("detecciones")
          .select("id, nivel, confianza, concluyente, tratamiento, foto_path, creado_en")
          .in("id", idsDeteccion)
      )
    : [];
  const porId = new Map(respaldos.map((d) => [d.id, d]));

  const urls = await urlsFirmadas([t.detecciones?.foto_path, ...respaldos.map((d) => d.foto_path)]);

  const ultimo = seguimientos.length
    ? {
        estado: seguimientos[seguimientos.length - 1].estado,
        fecha: seguimientos[seguimientos.length - 1].fecha,
      }
    : null;

  return {
    ...aTratamientoOut(t, urls, ultimo),
    seguimientos: seguimientos.map((s) => ({
      id: s.id,
      estado: s.estado,
      observaciones: s.observaciones ?? null,
      fecha: s.fecha,
      creado_en: s.creado_en,
      registrado_por: s.registrador?.nombre ?? null,
      deteccion: aDeteccionOut(porId.get(s.deteccion_id), urls),
    })),
  };
}

// ---------- Controladores ----------

export const crear = asyncHandler(async (req, res) => {
  const { deteccion_id, tipo, producto, fecha_aplicacion, responsable, observaciones } = req.body;

  const deteccion = await q(
    supabase
      .from("detecciones")
      .select("id, concluyente, tratamiento")
      .eq("id", deteccion_id)
      .maybeSingle()
  );
  if (!deteccion) throw new HttpError(404, "El análisis no existe");
  if (!deteccion.concluyente || !requiereTratamiento(deteccion.tratamiento)) {
    throw new HttpError(400, "Solo se registran tratamientos para análisis con Cirugía o Deshoje");
  }

  const nuevo = await q(
    supabase
      .from("tratamientos")
      .insert({
        deteccion_id,
        tipo,
        producto: producto ?? null,
        fecha_aplicacion,
        responsable,
        observaciones: observaciones ?? null,
        registrado_por: req.user.id,
      })
      .select("id")
      .single()
  );

  res.status(201).json(await cargarDetalle(nuevo.id));
});

export const listar = asyncHandler(async (req, res) => {
  const filtros = leerFiltros(req.query);
  const estado = req.query.estado ? String(req.query.estado) : "";
  if (estado && !FILTRO_ESTADOS.includes(estado)) throw new HttpError(400, "Estado no válido");

  const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 20, 1), 100);
  const pagina = Math.max(parseInt(req.query.pagina, 10) || 1, 1);
  const inicio = (pagina - 1) * limite;

  // El estado depende del último seguimiento: se filtra antes de paginar
  const ids = await idsFiltrados(filtros);
  const ultimos = await ultimosEstados(ids);
  const filtrados = estado
    ? ids.filter((id) => (ultimos.get(id)?.estado ?? "sin_seguimiento") === estado)
    : ids;
  const idsPagina = filtrados.slice(inicio, inicio + limite);

  const filas = idsPagina.length
    ? await q(supabase.from("tratamientos").select(CAMPOS).in("id", idsPagina))
    : [];
  const porId = new Map(filas.map((f) => [f.id, f]));
  const urls = await urlsFirmadas(filas.map((f) => f.detecciones?.foto_path));

  res.json({
    total: filtrados.length,
    pagina,
    limite,
    datos: idsPagina
      .map((id) => porId.get(id))
      .filter(Boolean)
      .map((t) => aTratamientoOut(t, urls, ultimos.get(t.id))),
  });
});

/** Cuántos tratamientos hay según su último estado de seguimiento. */
export const resumen = asyncHandler(async (req, res) => {
  const ids = await idsFiltrados(leerFiltros(req.query));
  const ultimos = await ultimosEstados(ids);

  const conteo = { mejorando: 0, estable: 0, empeorando: 0, sin_seguimiento: 0 };
  for (const id of ids) conteo[ultimos.get(id)?.estado ?? "sin_seguimiento"] += 1;

  res.json({ total: ids.length, ...conteo });
});

export const obtener = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!esUuid(id)) throw new HttpError(404, "Tratamiento no encontrado");
  res.json(await cargarDetalle(id));
});

export const agregarSeguimiento = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!esUuid(id)) throw new HttpError(404, "Tratamiento no encontrado");

  const tratamiento = await q(
    supabase
      .from("tratamientos")
      .select("id, fecha_aplicacion, detecciones(lote_id)")
      .eq("id", id)
      .maybeSingle()
  );
  if (!tratamiento) throw new HttpError(404, "Tratamiento no encontrado");

  const fecha = req.body.fecha ?? hoyLocal();
  if (fecha < tratamiento.fecha_aplicacion) {
    throw new HttpError(400, "El seguimiento no puede ser anterior a la aplicación del tratamiento");
  }

  const deteccionId = req.body.deteccion_id ?? null;
  if (deteccionId) {
    const respaldo = await q(
      supabase.from("detecciones").select("id, lote_id").eq("id", deteccionId).maybeSingle()
    );
    if (!respaldo) throw new HttpError(404, "El análisis de respaldo no existe");
    if (respaldo.lote_id !== tratamiento.detecciones?.lote_id) {
      throw new HttpError(400, "El análisis de respaldo debe ser del mismo lote");
    }
  }

  await q(
    supabase.from("seguimientos").insert({
      tratamiento_id: id,
      estado: req.body.estado,
      observaciones: req.body.observaciones ?? null,
      deteccion_id: deteccionId,
      fecha,
      registrado_por: req.user.id,
    })
  );

  res.status(201).json(await cargarDetalle(id));
});
