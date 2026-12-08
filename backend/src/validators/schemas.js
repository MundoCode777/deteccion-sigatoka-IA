import { z } from "zod";

const nombre = z.string().trim().min(2, "Escribe tu nombre completo").max(80, "El nombre es muy largo");

const correo = z.string().trim().toLowerCase().email("El correo no es válido").max(120);

const passwordFuerte = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(72, "La contraseña es demasiado larga")
  .refine(
    (v) => /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v),
    "La contraseña debe tener mayúscula, minúscula y número"
  );

export const registroSchema = z.object({ nombre, correo, password: passwordFuerte });

export const loginSchema = z.object({
  correo,
  password: z.string().min(1, "Escribe tu contraseña").max(72),
});

export const perfilSchema = z.object({ nombre, correo });

export const passwordSchema = z.object({
  actual: z.string().min(1, "Escribe tu contraseña actual").max(72),
  nueva: passwordFuerte,
});

export const asignarRolSchema = z.object({
  rol: z.string().trim().toLowerCase().min(1, "Elige un rol").max(30),
});

export const rolSchema = z.object({
  nombre: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "El nombre del rol debe tener al menos 3 caracteres")
    .max(30, "El nombre del rol es muy largo")
    .regex(/^[a-záéíóúñ0-9 _-]+$/, "El nombre solo puede tener letras, números, espacios, - y _"),
  permisos: z.array(z.string()).default([]),
});

const coordenada = (etiqueta, min, max) =>
  z
    .number({ message: `${etiqueta} no es válida` })
    .min(min, `${etiqueta} debe estar entre ${min} y ${max}`)
    .max(max, `${etiqueta} debe estar entre ${min} y ${max}`);

const puntoMapa = z.tuple([coordenada("La latitud", -90, 90), coordenada("La longitud", -180, 180)]);

export const loteSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre del lote debe tener al menos 2 caracteres")
    .max(60, "El nombre del lote es muy largo"),
  latitud: coordenada("La latitud", -90, 90),
  longitud: coordenada("La longitud", -180, 180),
  poligono: z
    .array(puntoMapa)
    .min(3, "El área necesita al menos 3 puntos")
    .max(100, "El área tiene demasiados puntos")
    .nullable()
    .optional(),
});

// ---------- Tratamientos y seguimientos ----------

const uuid = (mensaje) =>
  z
    .string({ message: mensaje })
    .trim()
    .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, mensaje);

// Texto opcional: si llega vacío se guarda como null
const textoOpcional = (max, etiqueta) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().max(max, `${etiqueta} es muy largo`).nullable().optional()
  );

// Mañana en formato AAAA-MM-DD (margen por diferencia de zona horaria)
const fechaMaxima = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

const fecha = (etiqueta) =>
  z
    .string({ message: `Elige la ${etiqueta}` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `La ${etiqueta} no es válida`)
    .refine((v) => !Number.isNaN(Date.parse(v)), `La ${etiqueta} no es válida`)
    .refine((v) => v <= fechaMaxima(), `La ${etiqueta} no puede ser futura`);

export const tratamientoSchema = z.object({
  deteccion_id: uuid("El análisis no es válido"),
  tipo: z.enum(["cirugia", "deshoje", "otro"], { message: "Elige el tipo de tratamiento" }),
  producto: textoOpcional(120, "El producto"),
  fecha_aplicacion: fecha("fecha de aplicación"),
  responsable: z
    .string({ message: "Escribe el responsable" })
    .trim()
    .min(2, "Escribe el nombre del responsable")
    .max(80, "El nombre del responsable es muy largo"),
  observaciones: textoOpcional(1000, "El texto de observaciones"),
});

export const seguimientoSchema = z.object({
  estado: z.enum(["mejorando", "estable", "empeorando"], { message: "Elige el estado de la planta" }),
  observaciones: textoOpcional(1000, "El texto de observaciones"),
  deteccion_id: z.preprocess(
    (v) => (v === "" ? null : v),
    uuid("El análisis no es válido").nullable().optional()
  ),
  fecha: fecha("fecha del seguimiento").optional(),
});