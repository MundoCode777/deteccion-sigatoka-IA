import { motion } from "framer-motion";
import { AlertTriangle, Leaf, MapPin, RefreshCw, Scissors } from "lucide-react";
import { estiloNivel } from "../../utils/niveles";

function urlIncrustada(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
  } catch {
    /* no es una URL válida */
  }
  return null;
}

function IconoTratamiento({ concluyente, nivel, clase }) {
  if (!concluyente) return <AlertTriangle className={clase} />;
  if (nivel <= 1) return <Leaf className={clase} />;
  return <Scissors className={clase} />;
}

export default function ResultadoAnalisis({ resultado, onNuevo }) {
  const {
    nivel,
    concluyente,
    diagnostico,
    tratamiento,
    mensaje,
    video,
    version_modelo: versionModelo,
    lotes,
  } = resultado;
  const confianza = Number(resultado.confianza);
  const probabilidades = Array.isArray(resultado.probabilidades) ? resultado.probabilidades : [];

  const estilo = concluyente
    ? estiloNivel(nivel)
    : {
        texto: "text-slate-700",
        fondo: "bg-slate-50",
        borde: "border-slate-300",
        barra: "bg-slate-400",
      };

  const incrustado = video ? urlIncrustada(video) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-4"
    >
      <div className={`rounded-2xl border p-5 ${estilo.fondo} ${estilo.borde}`}>
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-white p-3 shadow-sm">
            <IconoTratamiento
              concluyente={concluyente}
              nivel={nivel}
              clase={`h-7 w-7 ${estilo.texto}`}
            />
          </div>
          <div className="flex-1">
            <p className={`text-sm font-medium ${estilo.texto}`}>
              {concluyente ? `Nivel ${nivel}` : `Nivel más probable: ${nivel}`}
            </p>
            <h3 className="text-xl font-bold text-slate-900">{diagnostico}</h3>
            <p className="mt-1 text-sm text-slate-600">{mensaje}</p>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs text-slate-600">
            <span>Confianza del modelo</span>
            <span className="font-semibold">{confianza.toFixed(1)}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white">
            <div
              className={`h-full rounded-full ${estilo.barra}`}
              style={{ width: `${Math.min(confianza, 100)}%` }}
            />
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-white p-3 text-sm">
          <span className="text-slate-500">Tratamiento: </span>
          <span className="font-semibold text-slate-900">{tratamiento}</span>
        </div>
      </div>

      {video &&
        (incrustado ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black">
            <iframe
              title="Video del tratamiento"
              src={incrustado}
              className="aspect-video w-full"
              allow="accelerometer; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <a
            href={video}
            target="_blank"
            rel="noreferrer"
            className="block rounded-xl border border-slate-200 bg-white p-4 text-center font-medium text-emerald-700 hover:bg-slate-50"
          >
            Ver video de cómo hacerlo
          </a>
        ))}

      {probabilidades.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h4 className="mb-3 text-sm font-semibold text-slate-700">Probabilidad por nivel</h4>
          <div className="space-y-2">
            {probabilidades.map((p, i) => (
              <div key={i} className="flex items-center gap-3 text-xs">
                <span className="w-14 text-slate-500">Nivel {i}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${estiloNivel(i).barra}`}
                    style={{ width: `${Math.min(Number(p), 100)}%` }}
                  />
                </div>
                <span className="w-12 text-right font-medium text-slate-700">
                  {Number(p).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" />
          Lote: {lotes?.nombre ?? "—"}
        </span>
        <span>Modelo {versionModelo}</span>
      </div>

      <button
        type="button"
        onClick={onNuevo}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 font-medium text-white transition hover:bg-slate-800"
      >
        <RefreshCw className="h-4 w-4" />
        Analizar otra foto
      </button>
    </motion.div>
  );
}