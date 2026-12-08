/** Reduce la foto antes de enviarla (los celulares generan fotos muy pesadas). */
export async function reducirFoto(archivo, maxLado = 1600, calidad = 0.85) {
  if (!archivo.type.startsWith("image/")) {
    throw new Error("El archivo seleccionado no es una imagen");
  }

  const bitmap = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height));
  const ancho = Math.round(bitmap.width * escala);
  const alto = Math.round(bitmap.height * escala);

  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  lienzo.getContext("2d").drawImage(bitmap, 0, 0, ancho, alto);
  if (bitmap.close) bitmap.close();

  const blob = await new Promise((resolver) => lienzo.toBlob(resolver, "image/jpeg", calidad));
  if (!blob) throw new Error("No se pudo procesar la foto");

  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}

/** Pide la ubicación al dispositivo. Si no la dan, devuelve null sin molestar. */
export function obtenerUbicacion() {
  return new Promise((resolver) => {
    if (!navigator.geolocation) return resolver(null);
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolver({
          latitud: Number(pos.coords.latitude.toFixed(6)),
          longitud: Number(pos.coords.longitude.toFixed(6)),
        }),
      () => resolver(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  });
}