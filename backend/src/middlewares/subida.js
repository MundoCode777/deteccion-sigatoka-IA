import multer from "multer";

const subir = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.mimetype)) {
      return cb(new Error("TIPO"));
    }
    cb(null, true);
  },
}).single("foto");

/** Recibe la foto en el campo "foto" y responde con { detail } si falla. */
export function subirFoto(req, res, next) {
  subir(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ detail: "La foto supera los 8 MB" });
    }
    if (err.message === "TIPO") {
      return res.status(400).json({ detail: "Solo se aceptan fotos JPG, PNG o WebP" });
    }
    return res.status(400).json({ detail: "No se pudo leer la foto" });
  });
}