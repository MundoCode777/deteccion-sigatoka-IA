import { useRef } from "react";
import { Camera, Image as IconoImagen, X } from "lucide-react";

export default function SelectorFoto({ vista, onElegir, onQuitar, deshabilitado }) {
  const camara = useRef(null);
  const galeria = useRef(null);

  const alElegir = (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (archivo) onElegir(archivo);
  };

  return (
    <div className="space-y-3">
      {vista ? (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
          <img src={vista} alt="Foto a analizar" className="max-h-96 w-full object-contain" />
          {!deshabilitado && (
            <button
              type="button"
              onClick={onQuitar}
              className="absolute right-3 top-3 rounded-full bg-white/90 p-2 shadow hover:bg-white"
              aria-label="Quitar foto"
            >
              <X className="h-4 w-4 text-slate-700" />
            </button>
          )}
        </div>
      ) : (
        <div className="flex h-56 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-center text-sm text-slate-500">
          Toma una foto de la hoja o súbela desde la galería
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={deshabilitado}
          onClick={() => camara.current?.click()}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
        >
          <Camera className="h-5 w-5" />
          Cámara
        </button>
        <button
          type="button"
          disabled={deshabilitado}
          onClick={() => galeria.current?.click()}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <IconoImagen className="h-5 w-5" />
          Galería
        </button>
      </div>

      <input
        ref={camara}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={alElegir}
      />
      <input ref={galeria} type="file" accept="image/*" className="hidden" onChange={alElegir} />
    </div>
  );
}