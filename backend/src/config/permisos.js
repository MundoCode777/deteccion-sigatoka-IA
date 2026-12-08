// Catálogo de permisos del sistema (clave -> descripción)
export const PERMISOS = {
  "usuarios.ver": "Ver usuarios",
  "usuarios.asignar_rol": "Asignar rol a usuarios",
  "roles.gestionar": "Crear y modificar roles",
  "lotes.ver": "Ver lotes",
  "lotes.crear": "Registrar lotes",
  "lotes.editar": "Editar lotes",
  "lotes.eliminar": "Eliminar lotes",
  "detecciones.crear": "Realizar detecciones",
  "detecciones.ver": "Ver detecciones",
  "tratamientos.registrar": "Registrar tratamientos",
  "tratamientos.ver": "Ver tratamientos y seguimientos",
  "informes.ver": "Ver informes y estadísticas",
};

// Permisos con los que nace el rol "tecnico"
export const PERMISOS_TECNICO = [
  "lotes.ver",
  "detecciones.crear",
  "detecciones.ver",
  "tratamientos.registrar",
  "tratamientos.ver",
  "informes.ver",
];