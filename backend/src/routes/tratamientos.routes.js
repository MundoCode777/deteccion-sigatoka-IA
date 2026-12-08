import { Router } from "express";
import {
  agregarSeguimiento,
  crear,
  listar,
  obtener,
  resumen,
} from "../controllers/tratamientos.controller.js";
import { requierePermiso } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import { seguimientoSchema, tratamientoSchema } from "../validators/schemas.js";

const router = Router();

// /resumen va antes de /:id para que no se confunda con un identificador
router.get("/resumen", requierePermiso("tratamientos.ver"), resumen);
router.get("/", requierePermiso("tratamientos.ver"), listar);
router.post("/", requierePermiso("tratamientos.registrar"), validar(tratamientoSchema), crear);
router.get("/:id", requierePermiso("tratamientos.ver"), obtener);
router.post(
  "/:id/seguimientos",
  requierePermiso("tratamientos.registrar"),
  validar(seguimientoSchema),
  agregarSeguimiento
);

export default router;
