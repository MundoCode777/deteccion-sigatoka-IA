import { Router } from "express";
import { autenticar, requierePermiso } from "../middlewares/auth.js";
import { requiereClaveIA } from "../middlewares/claveIA.js";
import { registrar, listar } from "../controllers/entrenamientos.controller.js";

const router = Router();

router.post("/", requiereClaveIA, registrar);
router.get("/", autenticar, requierePermiso("roles.gestionar"), listar);

export default router;