<div align="center">

# 🍌 Sistema Inteligente de Detección de Sigatoka Negra en Banano

**Sistema de apoyo para la detección, registro y seguimiento de la Sigatoka negra en cultivos de banano mediante inteligencia artificial.**

![React](https://img.shields.io/badge/Frontend-React_19-61DAFB?style=for-the-badge&logo=react&logoColor=20232A)
![Express](https://img.shields.io/badge/Backend-Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![Supabase](https://img.shields.io/badge/Base_de_datos-Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Python](https://img.shields.io/badge/IA-Python_3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![TensorFlow](https://img.shields.io/badge/CNN-TensorFlow-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)
![scikit-learn](https://img.shields.io/badge/SVM-scikit--learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![FastAPI](https://img.shields.io/badge/Servicio-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)

</div>

---

## 📑 Contenido

- [Descripción](#-descripción)
- [Estado del proyecto](#-estado-del-proyecto)
- [Arquitectura](#️-arquitectura)
- [Módulos del sistema](#-módulos-del-sistema)
- [Modelo de IA (CNN + SVM)](#-modelo-de-ia-cnn--svm)
- [Resultados del modelo](#-resultados-del-modelo-v002)
- [Instalación y ejecución](#-instalación-y-ejecución)
- [API del servicio de IA](#-api-del-servicio-de-ia)
- [Lo que falta](#-lo-que-falta)
- [Configuración y seguridad](#-configuración-y-seguridad)
- [Estructura del repositorio](#-estructura-del-repositorio)

## 📌 Descripción

El sistema analiza fotos de hojas de banano para estimar el **nivel de Sigatoka negra (level 0 a 6)**, recomendar el tratamiento que corresponde según las reglas de la hacienda y llevar el registro de los lotes y su ubicación GPS.

Tiene cuatro partes:

| Parte | Tecnología | Función |
|---|---|---|
| **Aplicación web** | React 19, Tailwind, Leaflet | Usuarios, roles, lotes en el mapa y, más adelante, detecciones e informes |
| **Backend** | Node.js, Express 5, Supabase | API con autenticación JWT, permisos por rol, lotes con GPS |
| **Centro de IA** | Python, Tkinter | Aplicación de escritorio para etiquetar fotos, entrenar el modelo y administrar sus versiones |
| **Servicio de IA** | FastAPI | Recibe una foto y devuelve nivel, confianza y tratamiento usando el modelo activo |

## 📈 Estado del proyecto

- [x] **Módulo 1: Registro de usuario.** Registro, inicio de sesión, perfil, cambio de contraseña, gestión de usuarios y de roles con permisos.
- [x] **Módulo 2: Geolocalización y registro.** Lotes con latitud y longitud, mapa con capas base y buscador de direcciones.
- [ ] **Módulo 3: Detección de enfermedades.**
  - [x] Etiquetado del dataset (2 891 fotos clasificadas en 7 niveles).
  - [x] Entrenamiento del modelo híbrido CNN + SVM con versiones.
  - [x] Servicio FastAPI con recarga automática del modelo activo.
  - [ ] `POST /analizar` responde con error 500 (ver [Lo que falta](#-lo-que-falta)).
  - [ ] Captura y envío de la foto desde la aplicación web.
  - [ ] Registro de la detección (lote, ubicación, fecha y usuario).
- [ ] **Módulo 4: Recomendación y seguimiento de la planta.** Las reglas de tratamiento ya están en el servicio; falta registrar el tratamiento aplicado y su seguimiento.
- [ ] **Módulo 5: Visualización e informes.**
- [ ] Integración y pruebas del sistema completo.

## 🏗️ Arquitectura

```text
                         ┌──────────────────────────┐
 Usuario ──► Navegador ─►│ Aplicación web (React)   │  puerto 3000
                         └────────────┬─────────────┘
                                      │ JWT
                         ┌────────────▼─────────────┐        ┌────────────────────┐
                         │ Backend (Express)        │───────►│ Supabase           │
                         │ /auth /usuarios /roles   │        │ PostgreSQL         │
                         │ /perfil /lotes  /salud   │        └────────────────────┘
                         └────────────┬─────────────┘  puerto 8000
                                      │ (pendiente)
                         ┌────────────▼─────────────┐
                         │ Servicio de IA (FastAPI) │  puerto 5000
                         │ /salud  /analizar        │
                         └────────────┬─────────────┘
                                      │ carga la versión activa
                         ┌────────────▼─────────────┐
                         │ ia/modelos/versiones/    │◄── Centro de IA (Tkinter)
                         │   vNNN/modelo.cnnsvm     │    etiquetar · entrenar · versiones
                         └──────────────────────────┘
```

## 🧩 Módulos del sistema

### 1. 👤 Registro de usuario
- Registro de usuarios: nombre, correo, contraseña y rol.
- Perfil de usuario: edición de datos y cambio de contraseña.
- Asignación de rol a cada cuenta.
- Gestión de roles: creación, modificación y configuración de permisos.

### 2. 📍 Geolocalización y registro
- Registro de lotes con nombre, latitud y longitud.
- Selección de la ubicación en el mapa o por búsqueda de dirección.

### 3. 🔬 Detección de enfermedades
- Captura de la foto con la cámara o selección desde la galería.
- Envío al servicio de IA y clasificación con el modelo CNN + SVM.
- Registro del resultado: nivel, confianza, tratamiento, lote, ubicación, fecha y usuario.
- Si la confianza es baja, el resultado se marca como **no concluyente** y se pide otra foto.

### 4. 🌱 Recomendación y seguimiento de la planta
- Recomendación de tratamiento según el nivel.
- Registro del tratamiento aplicado: producto, fecha, responsable y observaciones.
- Seguimiento de la planta: mejorando, estable o empeorando.

### 5. 📊 Visualización e informes
- Historial de detecciones y marcadores en el mapa.
- Zonas afectadas y estadísticas.
- Generación de informes.

## 🧠 Modelo de IA (CNN + SVM)

El modelo es **híbrido**: una red convolucional extrae las características de la foto y un SVM decide el nivel.

```text
foto (224×224) ──► CNN (EfficientNetB0 o MobileNetV2) ──► 256 características ──► SVM (RBF) ──► level 0–6 + confianza
```

**Entrenamiento en tres fases** (`ia/nucleo/modelo.py`):

1. **CNN con la base congelada:** aprende a reconocer los niveles usando los pesos de ImageNet.
2. **Ajuste fino:** se liberan las últimas 30 capas de la CNN para adaptarlas a las fotos de la hacienda (con *early stopping*).
3. **SVM:** se entrena sobre las 256 características de la CNN y se elige `C` y `gamma` por F1 en validación.

Además:

- Durante el entrenamiento se aplican variaciones aleatorias a las fotos: giros, rotación, zoom, brillo y contraste.
- Los niveles con menos fotos pesan más (`class_weight`).
- El **umbral de confianza** se elige con las fotos de validación, nunca con las de prueba. Por debajo del umbral, el resultado es *no concluyente*.
- La CNN y el SVM se guardan juntos en un solo archivo, `modelo.cnnsvm`. Cada entrenamiento crea una versión nueva (`v001`, `v002`, …) y la versión activa se elige desde el Centro de IA.

### Niveles y tratamiento

| Level | Diagnóstico | Tratamiento |
|:---:|---|---|
| 0 – 1 | Planta sana | Ninguno |
| 2 – 4 | Sigatoka negra (etapa media) | **Cirugía**: retirar solo la parte afectada de la hoja |
| 5 – 6 | Sigatoka negra (etapa avanzada) | **Deshoje**: cortar la hoja completa de la mata |

### Dataset

2 891 fotos divididas en entrenamiento, validación y prueba:

| Level | Entrenamiento | Validación | Prueba | Total |
|:---:|---:|---:|---:|---:|
| 0 | 327 | 50 | 54 | 431 |
| 1 | 289 | 60 | 61 | 410 |
| 2 | 288 | 74 | 48 | 410 |
| 3 | 340 | 48 | 22 | 410 |
| 4 | 266 | 75 | 69 | 410 |
| 5 | 370 | 27 | 13 | 410 |
| 6 | 298 | 79 | 33 | 410 |
| **Total** | **2 178** | **413** | **300** | **2 891** |

## 📊 Resultados del modelo v002

Versión activa: **v002**, con CNN EfficientNetB0 + ajuste fino, 17 épocas, SVM `C=100`, `gamma="scale"` y umbral de confianza 0.85. Todos los resultados se miden con las **300 fotos de prueba**, que el modelo nunca vio al entrenar.

| Métrica | Todas las fotos | Solo concluyentes (≥ 0.85) |
|---|---:|---:|
| Fotos evaluadas | 300 | 173 (cobertura 57.7 %) |
| Acierto exacto del nivel | 58.7 % | 65.9 % |
| Acierto con ±1 nivel | 79.7 % | 77.5 % |
| **Acierto del tratamiento** (sana / cirugía / deshoje) | **71.3 %** | **71.1 %** |
| F1 macro | 0.545 | 0.591 |
| Enfermas dadas por sanas | 6 de 185 | 2 de 107 |
| Sanas dadas por enfermas | 10 de 115 | 2 de 66 |

> El objetivo era un 90 % de acierto en las fotos concluyentes y **todavía no se cumple**. El F1 en validación (0.787) es bastante más alto que en prueba (0.545), así que el modelo generaliza peor de lo que indica la validación.

### Matriz de confusión

<div align="center">
<img src="docs/img/matriz_confusion.png" alt="Matriz de confusión del modelo v002 con las fotos de prueba" width="560">
</div>

| Real \ Predicho | 0 | 1 | 2 | 3 | 4 | 5 | 6 | Total |
|:---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **0** | **44** | 9 | 0 | 0 | 0 | 0 | 1 | 54 |
| **1** | 13 | **39** | 5 | 0 | 2 | 0 | 2 | 61 |
| **2** | 0 | 5 | **35** | 2 | 4 | 0 | 2 | 48 |
| **3** | 0 | 0 | 1 | **7** | 0 | 14 | 0 | 22 |
| **4** | 0 | 1 | 5 | 1 | **13** | 23 | 26 | 69 |
| **5** | 0 | 0 | 0 | 1 | 1 | **8** | 3 | 13 |
| **6** | 0 | 0 | 0 | 0 | 3 | 0 | **30** | 33 |

Lo que muestra la matriz:

- **Los niveles 0, 1, 2 y 6 se reconocen bien.** La mayoría de errores entre 0 y 1 no cambian el tratamiento, porque ambos son *planta sana*.
- **El level 4 es el problema principal.** 49 de sus 69 fotos se clasifican como 5 o 6, así que el sistema recomendaría *deshoje* donde corresponde *cirugía*.
- **El level 3 se confunde con el 5** (14 de 22 fotos).
- **El level 5 tiene precisión baja (17.8 %)**: recibe muchas fotos que en realidad son de los niveles 3 y 4. Además solo tiene 13 fotos de prueba, así que su resultado es poco fiable.

### Precisión, recall y F1 por nivel

<div align="center">
<img src="docs/img/metricas_por_nivel.png" alt="Curvas de precisión, recall y F1 por nivel del modelo v002" width="760">
</div>

| Level | Precisión | Recall | F1 | Fotos de prueba |
|:---:|---:|---:|---:|---:|
| 0 | 77.2 % | 81.5 % | 0.793 | 54 |
| 1 | 72.2 % | 63.9 % | 0.678 | 61 |
| 2 | 76.1 % | 72.9 % | 0.745 | 48 |
| 3 | 63.6 % | 31.8 % | 0.424 | 22 |
| 4 | 56.5 % | 18.8 % | 0.283 | 69 |
| 5 | 17.8 % | 61.5 % | 0.276 | 13 |
| 6 | 46.9 % | 90.9 % | 0.619 | 33 |

- *Precisión:* de las fotos que el modelo dijo que eran de ese nivel, cuántas lo eran.
- *Recall:* de las fotos que realmente eran de ese nivel, cuántas encontró.

### Curva de confianza

Muestra cómo cambian el acierto y la cantidad de fotos con resultado concluyente al subir el umbral. Se calcula con las fotos de **validación**. Con 0.85 se obtiene el mejor acierto (86.2 %), pero solo el 65 % de las fotos dan un resultado concluyente.

<div align="center">
<img src="docs/img/curva_confianza.png" alt="Curva de acierto y cobertura según el umbral de confianza" width="760">
</div>

### Curvas de entrenamiento

> ⚠️ **Pendiente.** El entrenamiento muestra el acierto de cada época en el Centro de IA, pero **no guarda el historial** (`history` de Keras). Por eso todavía no se pueden dibujar las curvas de acierto y pérdida por época. Ver [Lo que falta](#-lo-que-falta).

## 🚀 Instalación y ejecución

### Requisitos previos

- [Node.js](https://nodejs.org/) 20 o superior y npm.
- [Python](https://www.python.org/) 3.12.
- [Git](https://git-scm.com/).
- Un proyecto de [Supabase](https://supabase.com/).

### 1. Clonar el repositorio

```bash
git clone <URL_DEL_REPOSITORIO>
cd deteccion-sigatoka-IA
```

### 2. Backend (Express)

Crea `backend/.env` con estas variables:

| Variable | Descripción |
|---|---|
| `PORT` | Puerto de la API (por defecto `8000`) |
| `SUPABASE_URL` | URL del proyecto de Supabase |
| `SUPABASE_SERVICE_KEY` | Clave `service_role` (solo en el servidor) |
| `JWT_SECRET` | Secreto para firmar los tokens |
| `JWT_EXPIRA` | Duración del token (por defecto `60m`) |
| `FRONTEND_URL` | Origen permitido por CORS (con `npm start` es `http://localhost:3000`) |
| `ADMIN_NOMBRE`, `ADMIN_CORREO`, `ADMIN_PASSWORD` | Cuenta de administrador que se crea al iniciar |

```bash
cd backend
npm install
npm run dev        # o: npm start
```

### 3. Aplicación web (React)

En la raíz del proyecto:

```bash
npm install
npm start          # http://localhost:3000
```

La URL del backend se toma de `REACT_APP_API_URL` (por defecto `http://localhost:8000`).

### 4. Centro de IA y servicio de IA (Python)

```bash
cd ia
python -m venv venv
venv\Scripts\activate                 # Windows  (Linux/macOS: source venv/bin/activate)
pip install -r requirements.txt
pip install fastapi uvicorn python-multipart
```

Crea `ia/.env`:

```env
BACKEND_URL=http://localhost:8000
CLAVE_IA=<clave compartida con el backend>
SERVICIO_PUERTO=5000
```

| Comando (desde `ia/`) | Qué abre |
|---|---|
| `python iniciar.py` | **Centro de IA**: etiquetar fotos, entrenar y activar versiones |
| `python iniciar_servicio.py` | **Servicio de IA** en `http://127.0.0.1:5000` (documentación en `/docs`) |

Las fotos (`ia/datos/`) y los modelos (`ia/modelos/`) no se suben al repositorio por su tamaño.

## 🔌 API del servicio de IA

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/salud` | Indica si hay un modelo cargado y su versión |
| `POST` | `/analizar` | Recibe la foto (campo `foto`, máximo 8 MB) y devuelve el diagnóstico |

Si `CLAVE_IA` está definida, `/analizar` exige el header `X-API-Key`. El servicio revisa cada 5 s si se activó otra versión y la carga sin reiniciarse.

Formato de la respuesta de `/analizar`:

```json
{
  "nivel": 4,
  "confianza": 91.3,
  "concluyente": true,
  "diagnostico": "Sigatoka negra (etapa media)",
  "tratamiento": "Cirugía",
  "mensaje": "Retire solo la parte afectada de la hoja.",
  "video": "",
  "probabilidades": { "0": 0.1, "1": 0.2, "2": 1.4, "3": 2.0, "4": 91.3, "5": 3.6, "6": 1.4 },
  "version_modelo": "v002"
}
```

## 🧾 Lo que falta

**Errores conocidos**

- [ ] **`POST /analizar` responde 500.** `servicio/api.py` pasa una imagen PIL a `ModeloHibrido.predecir`, que solo acepta bytes o una ruta. Además usa un umbral fijo de 0.60 en vez del umbral entrenado (`meta["umbral"]`) y no convierte bien `probabilidades`, que es un diccionario.
- [ ] **El backend no tiene la ruta `POST /entrenamientos`**, que el Centro de IA usa para registrar cada entrenamiento. Además falta `ia/.env` con `CLAVE_IA`, por eso v001 y v002 aparecen como *pendientes de envío*.
- [ ] **`FRONTEND_URL` tiene por defecto `http://localhost:5173` (Vite)**, pero el frontend usa Create React App en el puerto 3000. Si no se define en `.env`, CORS bloquea las peticiones.

**Pendientes del modelo**

- [ ] Guardar el historial de cada época (`historial.json`) para dibujar las curvas de entrenamiento.
- [ ] Mejorar los niveles 3, 4 y 5: revisar sus etiquetas, sumar fotos de prueba y validación del level 5 (solo hay 13 y 27) y evaluar un modelo por tratamiento (3 clases) además del de 7 niveles.
- [ ] Alcanzar el objetivo de 90 % de acierto en las fotos concluyentes.

**Pendientes del sistema**

- [ ] Agregar `fastapi`, `uvicorn` y `python-multipart` a `ia/requirements.txt`.
- [ ] Conectar el backend con el servicio de IA y la pantalla de detección del frontend.
- [ ] Tablas y pantallas de detecciones, tratamientos y seguimiento (módulos 3 a 5).
- [ ] Videos de cirugía y deshoje (`VIDEO_CIRUGIA` y `VIDEO_DESHOJE` en `ia/servicio/ajustes.py`).
- [ ] Sacar `backend/node_modules/` del control de versiones.
- [ ] Pruebas automáticas del backend y del servicio de IA.

## 🔐 Configuración y seguridad

- Las credenciales van en archivos `.env`, que no se suben al repositorio.
- La clave `service_role` de Supabase solo se usa en el backend, nunca en el navegador.
- Las contraseñas se guardan con `bcrypt` y las sesiones usan JWT con expiración.
- El backend usa `helmet`, CORS restringido, límite de peticiones en `/auth` y validación con `zod`.
- Los permisos de cada rol se validan en el servidor.
- El servicio de IA solo escucha en `127.0.0.1` y puede exigir `X-API-Key`.

## 📁 Estructura del repositorio

```text
deteccion-sigatoka-IA/
├── src/                     # Aplicación web (React)
│   ├── api/                 #   cliente HTTP
│   ├── components/          #   layout, lotes (mapa), formularios
│   ├── context/             #   sesión del usuario
│   ├── pages/               #   Login, Register, Dashboard, Lotes, Perfil, admin/
│   └── utils/
├── backend/                 # API (Express + Supabase)
│   ├── server.js
│   └── src/
│       ├── config/          #   variables de entorno, permisos, cuenta inicial
│       ├── controllers/     #   auth, usuarios, roles, perfil, lotes
│       ├── middlewares/     #   autenticación, validación, errores
│       ├── routes/
│       └── validators/
├── ia/                      # Inteligencia artificial (Python)
│   ├── iniciar.py           #   abre el Centro de IA
│   ├── iniciar_servicio.py  #   abre el servicio FastAPI
│   ├── interfaz/            #   pestañas Etiquetar, Entrenar, Versiones
│   ├── nucleo/              #   modelo CNN+SVM, dataset, evaluación, versiones
│   ├── entrenamiento/       #   preparación de datos y entrenamiento
│   ├── servicio/            #   API de análisis
│   ├── conexion/            #   envío de registros al backend
│   ├── datos/               #   fotos por nivel (no se sube)
│   └── modelos/             #   versiones del modelo (no se sube)
└── docs/img/                # Gráficas del README
```

## ⚠️ Alcance y consideraciones

Los resultados del modelo son una **herramienta de apoyo** y deben interpretarse según el rendimiento medido arriba. El diagnóstico y las recomendaciones deben validarse con criterio técnico agrícola antes de decidir el manejo del cultivo, sobre todo en los niveles 3 a 5, donde el modelo todavía se equivoca más.

## 👨‍💻 Desarrollo

Proyecto académico de tesis, desarrollado módulo por módulo.

---

<div align="center">

**🍃 Tecnología e inteligencia artificial al servicio del cultivo de banano.**

</div>
