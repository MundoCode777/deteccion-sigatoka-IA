import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  ClipboardCheck,
  Leaf,
  MapPin,
  ScanSearch,
  ShieldCheck,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { listarLotes, resumenDetecciones } from "../api/detecciones";
import { resumenTratamientos } from "../api/tratamientos";
import { estiloNivel } from "../utils/niveles";
import { ESTADOS } from "../components/tratamientos/estados";

const ACCESOS = [
  {
    to: "/lotes",
    titulo: "Lotes",
    desc: "Registra y ubica tus lotes",
    icon: MapPin,
    permiso: "lotes.ver",
    color: "bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white",
  },
  {
    to: "/deteccion",
    titulo: "Detección",
    desc: "Analiza una hoja con la IA",
    icon: ScanSearch,
    permiso: "detecciones.crear",
    color: "bg-lime-100 text-lime-700 group-hover:bg-lime-600 group-hover:text-white",
  },
  {
    to: "/tratamientos",
    titulo: "Tratamientos",
    desc: "Sigue la evolución de las plantas",
    icon: ClipboardCheck,
    permiso: "tratamientos.ver",
    color: "bg-amber-100 text-amber-700 group-hover:bg-amber-500 group-hover:text-white",
  },
  {
    to: "/admin/usuarios",
    titulo: "Usuarios",
    desc: "Asigna roles a las cuentas",
    icon: Users,
    permiso: "usuarios.ver",
    color: "bg-teal-100 text-teal-700 group-hover:bg-teal-600 group-hover:text-white",
  },
  {
    to: "/admin/roles",
    titulo: "Roles y permisos",
    desc: "Crea roles y configura permisos",
    icon: ShieldCheck,
    permiso: "roles.gestionar",
    color: "bg-green-100 text-green-700 group-hover:bg-green-700 group-hover:text-white",
  },
  {
    to: "/perfil",
    titulo: "Mi perfil",
    desc: "Edita tus datos y contraseña",
    icon: User,
    color: "bg-yellow-100 text-yellow-700 group-hover:bg-yellow-400 group-hover:text-emerald-950",
  },
];

const PASOS = [
  { icon: ScanSearch, titulo: "Analiza la hoja", desc: "Toma una foto y la IA indica el nivel de Sigatoka." },
  { icon: ClipboardCheck, titulo: "Registra el tratamiento", desc: "Anota la cirugía o el deshoje aplicado." },
  { icon: TrendingUp, titulo: "Da seguimiento", desc: "Indica si la planta mejora, sigue estable o empeora." },
];

const ORDEN_ESTADOS = ["mejorando", "estable", "empeorando", "sin_seguimiento"];

const aparecer = (retraso = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay: retraso, ease: "easeOut" },
});

export default function Dashboard() {
  const { usuario, tiene, getToken } = useAuth();
  const tokenRef = useRef(getToken);
  tokenRef.current = getToken;

  const verLotes = tiene("lotes.ver");
  const verDetecciones = tiene("detecciones.ver");
  const verTratamientos = tiene("tratamientos.ver");

  const [datos, setDatos] = useState({ lotes: null, detecciones: null, tratamientos: null });
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const token = tokenRef.current();
    Promise.allSettled([
      verLotes ? listarLotes(token) : Promise.resolve(null),
      verDetecciones ? resumenDetecciones(token, "") : Promise.resolve(null),
      verTratamientos ? resumenTratamientos(token) : Promise.resolve(null),
    ]).then(([lotes, detecciones, tratamientos]) => {
      setDatos({
        lotes: lotes.status === "fulfilled" ? lotes.value : null,
        detecciones: detecciones.status === "fulfilled" ? detecciones.value : null,
        tratamientos: tratamientos.status === "fulfilled" ? tratamientos.value : null,
      });
      setCargando(false);
    });
  }, [verLotes, verDetecciones, verTratamientos]);

  const accesos = ACCESOS.filter((a) => !a.permiso || tiene(a.permiso));
  const { lotes, detecciones, tratamientos } = datos;

  const cifras = [
    verLotes && {
      clave: "lotes",
      titulo: "Lotes registrados",
      valor: lotes?.length ?? 0,
      detalle: "Áreas de la hacienda",
      icon: MapPin,
      estilo: "from-emerald-500 to-green-600",
    },
    verDetecciones && {
      clave: "detecciones",
      titulo: "Análisis realizados",
      valor: detecciones?.total ?? 0,
      detalle: `${detecciones?.concluyentes ?? 0} concluyentes`,
      icon: ScanSearch,
      estilo: "from-lime-500 to-green-600",
    },
    verTratamientos && {
      clave: "tratamientos",
      titulo: "Tratamientos",
      valor: tratamientos?.total ?? 0,
      detalle: `${tratamientos?.empeorando ?? 0} van empeorando`,
      icon: ClipboardCheck,
      estilo: "from-amber-400 to-yellow-500",
      alerta: (tratamientos?.empeorando ?? 0) > 0,
    },
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <motion.div
        {...aparecer()}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-800 via-green-700 to-lime-600 p-6 text-white shadow-lg sm:p-8"
      >
        <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-yellow-300/20 blur-2xl" />
        <p className="text-sm text-white/80">Bienvenido</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Hola, {usuario.nombre.split(" ")[0]} 🍌</h2>
        <p className="mt-2 max-w-xl text-sm text-white/85">
          Tu rol es <span className="font-semibold capitalize text-yellow-300">{usuario.rol}</span>. Desde aquí
          podrás detectar la Sigatoka Negra, registrar tratamientos y dar seguimiento a cada lote.
        </p>
      </motion.div>

      {/* Cifras rápidas */}
      {cifras.length > 0 && (
        <div className={`grid gap-4 sm:grid-cols-2 ${cifras.length >= 3 ? "lg:grid-cols-3" : ""}`}>
          {cifras.map((c, i) => (
            <motion.div
              key={c.clave}
              {...aparecer(0.1 + i * 0.08)}
              whileHover={{ y: -4 }}
              className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm"
            >
              <div
                className={`absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br opacity-10 ${c.estilo}`}
              />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-500">{c.titulo}</p>
                  {cargando ? (
                    <div className="mt-2 h-9 w-16 animate-pulse rounded-lg bg-slate-100" />
                  ) : (
                    <p className="mt-1 text-3xl font-bold text-emerald-950">
                      <Contador valor={c.valor} />
                    </p>
                  )}
                </div>
                <span className={`rounded-xl bg-gradient-to-br p-3 text-white shadow-md ${c.estilo}`}>
                  <c.icon className="h-6 w-6" />
                </span>
              </div>
              <p className={`mt-2 text-xs font-medium ${c.alerta ? "text-red-600" : "text-slate-500"}`}>
                {cargando ? "Cargando…" : c.detalle}
              </p>
            </motion.div>
          ))}
        </div>
      )}

      {/* Gráficos */}
      {(verDetecciones || verTratamientos) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {verDetecciones && (
            <motion.div
              {...aparecer(0.3)}
              className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm"
            >
              <Encabezado icon={BarChart3} titulo="Estado del cultivo" desc="Análisis concluyentes por nivel" />
              <BarrasNivel porNivel={detecciones?.por_nivel} cargando={cargando} />
            </motion.div>
          )}

          {verTratamientos && (
            <motion.div
              {...aparecer(0.38)}
              className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm"
            >
              <Encabezado icon={Activity} titulo="Evolución de tratamientos" desc="Según el último seguimiento" />
              <BarraEstados resumen={tratamientos} cargando={cargando} />
            </motion.div>
          )}
        </div>
      )}

      {/* Accesos rápidos */}
      <div>
        <motion.h3 {...aparecer(0.4)} className="mb-3 font-semibold text-emerald-950">
          Accesos rápidos
        </motion.h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accesos.map(({ to, titulo, desc, icon: Icono, color }, i) => (
            <motion.div key={to} {...aparecer(0.45 + i * 0.06)}>
              <Link
                to={to}
                className="group flex h-full items-center gap-4 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg"
              >
                <span className={`rounded-xl p-3 transition duration-300 group-hover:scale-110 ${color}`}>
                  <Icono className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-emerald-950">{titulo}</span>
                  <span className="block text-sm text-slate-500">{desc}</span>
                </span>
                <ArrowRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-600" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Cómo funciona */}
      <motion.div
        {...aparecer(0.6)}
        className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-yellow-50 p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <Leaf className="h-5 w-5 text-emerald-600" />
          <h3 className="font-semibold text-emerald-950">Cómo funciona</h3>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {PASOS.map(({ icon: Icono, titulo, desc }, i) => (
            <motion.div
              key={titulo}
              {...aparecer(0.7 + i * 0.1)}
              className="relative flex gap-3 rounded-2xl bg-white/80 p-4 shadow-sm"
            >
              <motion.span
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md"
              >
                <Icono className="h-5 w-5" />
              </motion.span>
              <div>
                <p className="text-xs font-semibold text-yellow-600">Paso {i + 1}</p>
                <p className="font-semibold text-emerald-950">{titulo}</p>
                <p className="text-sm text-slate-500">{desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

/** Número que sube animado desde 0 hasta el valor. */
function Contador({ valor, duracion = 900 }) {
  const [mostrado, setMostrado] = useState(0);

  useEffect(() => {
    let cuadro;
    const inicio = performance.now();
    const paso = (ahora) => {
      const avance = Math.min((ahora - inicio) / duracion, 1);
      const suave = 1 - Math.pow(1 - avance, 3);
      setMostrado(Math.round(valor * suave));
      if (avance < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [valor, duracion]);

  return mostrado.toLocaleString("es-EC");
}

function Encabezado({ icon: Icono, titulo, desc }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="rounded-xl bg-emerald-100 p-2 text-emerald-700">
        <Icono className="h-5 w-5" />
      </span>
      <div>
        <h3 className="font-semibold text-emerald-950">{titulo}</h3>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
    </div>
  );
}

function BarrasNivel({ porNivel, cargando }) {
  if (cargando) return <div className="h-44 animate-pulse rounded-xl bg-slate-100" />;

  const entradas = Object.entries(porNivel ?? {}).map(([n, c]) => [Number(n), c]);
  const maximo = Math.max(1, ...entradas.map(([, c]) => c));
  const total = entradas.reduce((s, [, c]) => s + c, 0);

  if (!total) {
    return <p className="py-12 text-center text-sm text-slate-500">Aún no hay análisis concluyentes.</p>;
  }

  return (
    <div>
      <div className="flex h-40 items-end gap-2">
        {entradas.map(([nivel, cantidad], i) => (
          <div key={nivel} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-xs font-semibold text-slate-600">{cantidad}</span>
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: `${Math.max((cantidad / maximo) * 100, cantidad ? 4 : 0)}%` }}
              transition={{ duration: 0.8, delay: 0.4 + i * 0.07, ease: "easeOut" }}
              className={`w-full rounded-t-lg ${estiloNivel(nivel).barra}`}
              title={`Nivel ${nivel}: ${cantidad}`}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2 border-t border-slate-100 pt-1">
        {entradas.map(([nivel]) => (
          <span key={nivel} className="flex-1 text-center text-[11px] text-slate-500">
            N{nivel}
          </span>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
        {[
          [0, "Sana (0-1)"],
          [2, "Cirugía (2-4)"],
          [5, "Deshoje (5-6)"],
        ].map(([n, texto]) => (
          <span key={texto} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-full ${estiloNivel(n).barra}`} />
            {texto}
          </span>
        ))}
      </div>
    </div>
  );
}

function BarraEstados({ resumen, cargando }) {
  if (cargando) return <div className="h-44 animate-pulse rounded-xl bg-slate-100" />;

  const total = resumen?.total ?? 0;
  if (!total) {
    return <p className="py-12 text-center text-sm text-slate-500">Aún no hay tratamientos registrados.</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex h-5 overflow-hidden rounded-full bg-slate-100">
        {ORDEN_ESTADOS.map((estado, i) => {
          const cantidad = resumen[estado] ?? 0;
          if (!cantidad) return null;
          return (
            <motion.div
              key={estado}
              initial={{ width: 0 }}
              animate={{ width: `${(cantidad / total) * 100}%` }}
              transition={{ duration: 0.8, delay: 0.45 + i * 0.12, ease: "easeOut" }}
              className={ESTADOS[estado].punto}
              title={`${ESTADOS[estado].texto}: ${cantidad}`}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {ORDEN_ESTADOS.map((estado, i) => {
          const e = ESTADOS[estado];
          const cantidad = resumen[estado] ?? 0;
          return (
            <motion.div
              key={estado}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6 + i * 0.08 }}
              className={`rounded-xl border p-3 ${e.tarjeta}`}
            >
              <span className="flex items-center gap-1.5 text-xs text-slate-600">
                <span className={`h-2 w-2 rounded-full ${e.punto}`} />
                {e.texto}
              </span>
              <span className={`mt-0.5 flex items-baseline gap-1.5 text-xl font-bold ${e.valor}`}>
                <Contador valor={cantidad} />
                <span className="text-xs font-medium text-slate-400">
                  {Math.round((cantidad / total) * 100)}%
                </span>
              </span>
            </motion.div>
          );
        })}
      </div>

      <Link
        to="/tratamientos"
        className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-800"
      >
        Ver tratamientos <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
