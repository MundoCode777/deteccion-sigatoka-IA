import { Router } from "express";
import { autenticar, requierePermiso } from "../middlewares/auth.js";
import { subirFoto } from "../middlewares/subida.js";
import { crear, listar, obtener, resumen } from "../controllers/detecciones.controller.js";

const router = Router();

router.use(autenticar);

router.post("/", requierePermiso("detecciones.crear"), subirFoto, crear);
router.get("/resumen", requierePermiso("detecciones.ver"), resumen);
router.get("/", requierePermiso("detecciones.ver"), listar);
router.get("/:id", requierePermiso("detecciones.ver"), obtener);

export default router;