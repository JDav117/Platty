<div align="center">
  <a href="https://github.com/JDav117/Platty">
    <img src="Frontend/public/platty_naranja_apetito.png" alt="Platty Logo" width="120" style="animation: float 3s ease-in-out infinite; display: inline-block;">
  </a>

  <h1 align="center" style="font-size: 2.5rem; font-weight: 800; background: linear-gradient(135deg, #FEC021, #C68F26); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">Platty</h1>

  <p align="center" style="font-size: 1.2rem; color: #666;">
    <strong><em>Cocina, postea y saborea.</em></strong>
  </p>

  <p align="center">
    Red social de cocina para compartir recetas, descubrir nuevas ideas y conectar con foodies.
  </p>

  <!-- Badges -->
  <p align="center">
    <a href="https://github.com/JDav117/Platty/actions/workflows/ci.yml"><img src="https://github.com/JDav117/Platty/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
    <img src="https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=white&style=for-the-badge" alt="React 19">
    <img src="https://img.shields.io/badge/Vite-6.4-646CFF?logo=vite&logoColor=white&style=for-the-badge" alt="Vite 6">
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white&style=for-the-badge" alt="Tailwind CSS 3.4">
    <img src="https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white&style=for-the-badge" alt="Node.js 22">
    <img src="https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white&style=for-the-badge" alt="Express 4.21">
    <img src="https://img.shields.io/badge/Supabase-Cloud-3FCF8E?logo=supabase&logoColor=white&style=for-the-badge" alt="Supabase Cloud">
    <img src="https://img.shields.io/badge/Zustand-State_Mgmt-443E38?logo=react&logoColor=white&style=for-the-badge" alt="Zustand">
    <img src="https://img.shields.io/badge/Passport-OAuth-34E27A?logo=passport&logoColor=white&style=for-the-badge" alt="Passport OAuth">
    <img src="https://img.shields.io/badge/Cloudinary-Images-3448C5?logo=cloudinary&logoColor=white&style=for-the-badge" alt="Cloudinary">
    <img src="https://img.shields.io/badge/Nodemailer-Email-30B980?logo=gmail&logoColor=white&style=for-the-badge" alt="Nodemailer">
    <img src="https://img.shields.io/badge/JWT-Auth-000000?logo=jsonwebtokens&logoColor=white&style=for-the-badge" alt="JWT">
    <img src="https://img.shields.io/badge/Zustand-Persist-443E38?logo=react&logoColor=white&style=for-the-badge" alt="Zustand Persist">
  </p>
</div>

<hr>

## Tabla de Contenidos

- [Descripción](#descripción)
- [Características](#características)
- [Stack Tecnológico](#stack-tecnológico)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Instalación](#instalación)
  - [Prerrequisitos](#prerrequisitos)
  - [Configuración del Frontend](#configuración-del-frontend)
  - [Configuración del Backend](#configuración-del-backend)
- [Variables de Entorno](#variables-de-entorno)
- [Base de Datos (Supabase)](#base-de-datos-supabase)
- [Autenticación](#autenticación)
- [API Endpoints](#api-endpoints)
- [Despliegue](#despliegue)
- [Contribución](#contribución)
- [Licencia](#licencia)

<hr>

## Descripción

**Platty** es una red social de cocina donde los usuarios pueden compartir sus recetas, explorar nuevas ideas culinarias, interactuar con la comunidad a través de comentarios y calificaciones, y guardar sus platos favoritos. Construida con un stack moderno JavaScript (React + Node.js) sobre Supabase Cloud.

## Características

- **Registro e inicio de sesión** con email + OTP y Google OAuth
- **Verificación de email** mediante código numérico OTP
- **Restricción de dominios** de email (solo Gmail, Hotmail, Outlook, etc.)
- **Recetas CRUD** con imágenes, ingredientes y pasos detallados
- **Galería de imágenes** vía Cloudinary
- **Búsqueda en tiempo real** con debounce y filtros en la URL (categoría, dificultad, tiempo, orden)
- **Modo cocina**: un paso a la vez en letra grande, con la pantalla encendida (Screen Wake Lock)
- **Ingredientes y pasos marcables** mientras cocinas
- **Perfiles públicos** con estadísticas reales (recetas, veces guardadas, promedio)
- **Compartir** con la hoja nativa del teléfono o copiando el enlace
- **Calificaciones** (1-5 estrellas) y **comentarios** anidados
- **Favoritos** para guardar recetas
- **Perfiles de usuario** con avatar y estadísticas
- **Panel de administración** con dashboard, gestión de usuarios, recetas y categorías
- **Exportación de reportes** en Excel y PDF
- **Auditoría** de acciones CRUD
- **Modo oscuro** / claro
- **Diseño responsive** (mobile-first con BottomNav)
- **Identidad "naranja apetito"** (del logo `platty_naranja_apetito.png`): naranja + ámbar, azul noche y petróleo como contraste; íconos y colores por categoría; tipografía Gabarito + Manrope; animaciones ligeras solo con CSS (vapor en la portada, aparición al hacer scroll, transiciones de vista) que se apagan con "reducir movimiento"

## Stack Tecnológico

### Frontend

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| [React](https://react.dev/) | 19.0 | UI framework |
| [Vite](https://vitejs.dev/) | 6.4 | Build tool / bundler |
| [Tailwind CSS](https://tailwindcss.com/) | 3.4 | Estilos utilitarios sobre tokens OKLCH |
| [Zustand](https://github.com/pmndrs/zustand) | — | Estado global persistente |
| [React Router](https://reactrouter.com/) | 7 | Enrutamiento SPA |
| [Axios](https://axios-http.com/) | — | HTTP client |
| [sonner](https://sonner.emilkowal.ski/) | — | Notificaciones toast |
| [react-icons](https://react-icons.github.io/react-icons/) | — | Iconos SVG |
| [Recharts](https://recharts.org/) | 2 | Gráficas del panel (carga diferida) |
| [Fontsource](https://fontsource.org/) | 5 | Gabarito y Manrope alojadas localmente |

### Backend

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| [Node.js](https://nodejs.org/) | 22 | Runtime |
| [Express](https://expressjs.com/) | 4.21 | Framework HTTP |
| [Supabase JS](https://supabase.com/docs/reference/javascript) | 2.49 | Cliente PostgreSQL |
| [Passport](http://www.passportjs.org/) | — | Google OAuth |
| [JWT](https://jwt.io/) | — | Autenticación Bearer |
| [bcrypt](https://github.com/kelektiv/node.bcrypt.js) | 6 | Hash de contraseñas (12 rondas) |
| [Nodemailer](https://nodemailer.com/) | — | Envío de emails (OTP, recuperación) |
| [Cloudinary](https://cloudinary.com/) | 2.5 | Almacenamiento de imágenes |
| [Multer](https://github.com/expressjs/multer) | 2 | Upload de archivos (con verificación de firma) |
| [Joi](https://joi.dev/) | 17.13 | Validación de schemas |
| [Morgan](https://github.com/expressjs/morgan) | — | Logging HTTP |
| [Helmet](https://helmetjs.github.io/) | 8 | Seguridad HTTP headers |
| [Express Rate Limit](https://github.com/express-rate-limit/express-rate-limit) | 7 | Rate limiting |
| [PDFKit](https://pdfkit.org/) | — | Generación de PDF |
| [ExcelJS](https://github.com/exceljs/exceljs) | — | Exportación Excel |
| [compression](https://github.com/expressjs/compression) | 1.8 | Compresión de respuestas |

### Base de Datos

| Tecnología | Propósito |
|------------|-----------|
| [Supabase Cloud](https://supabase.com/) | PostgreSQL administrado + REST API |
| [Supabase RLS](https://supabase.com/docs/guides/auth/row-level-security) | Seguridad a nivel de fila |

## Estructura del Proyecto

```
Platty/
├── Backend/                      # API REST (Express + Supabase)
│   ├── src/
│   │   ├── config/               # Configuraciones (db, cloudinary, passport)
│   │   ├── middlewares/           # Auth, validación, upload, rate limiter
│   │   ├── models/               # Capa de datos (Supabase queries)
│   │   ├── routes/               # Rutas Express
│   │   │   ├── admin/            # Rutas administrativas
│   │   │   ├── auth.routes.js    # Auth local + OTP
│   │   │   ├── auth.google.routes.js  # Google OAuth
│   │   │   ├── recipes.routes.js
│   │   │   ├── users.routes.js
│   │   │   ├── categories.routes.js
│   │   │   ├── comments.routes.js
│   │   │   ├── ratings.routes.js
│   │   │   ├── favorites.routes.js
│   │   │   └── search.routes.js
│   │   ├── utils/                # Email, slugs, PDF, Excel
│   │   └── validations/          # Schemas Joi
│   ├── supabase/
│   │   └── migrations/           # Migraciones SQL
│   ├── server.js                 # Entry point
│   └── package.json
│
├── Frontend/                     # SPA (React + Vite + Tailwind)
│   ├── public/                   # Assets estáticos
│   ├── src/
│   │   ├── api/                  # Cliente Axios + endpoints
│   │   ├── components/
│   │   │   ├── admin/            # Sidebar admin
│   │   │   ├── auth/             # ProtectedRoute, AdminRoute
│   │   │   ├── comments/         # Form, item, section
│   │   │   ├── layout/           # Navbar, BottomNav, ProfileLayout
│   │   │   ├── profile/          # Info, recipes, favorites, settings
│   │   │   ├── recipes/          # Card, detail, form
│   │   │   └── ui/               # Button, SearchBar, Spinner, etc.
│   │   ├── pages/                # Páginas del router
│   │   ├── store/                # Zustand stores
│   │   └── utils/                # Formateo, constantes
│   ├── tailwind.config.js        # Paleta de colores personalizada
│   ├── vite.config.js            # Proxy API
│   └── package.json
│
├── .gitignore
└── README.md
```

## Instalación

### Prerrequisitos

- [Node.js](https://nodejs.org/) >= 18
- [npm](https://www.npmjs.com/) >= 9
- Una cuenta en [Supabase Cloud](https://supabase.com/) (gratuita)
- (Opcional) Cuenta en [Cloudinary](https://cloudinary.com/) para imágenes
- (Opcional) Credenciales [Google OAuth](https://console.cloud.google.com/apis/credentials)

### Configuración del Frontend

```bash
cd Frontend
npm install
```

### Configuración del Backend

```bash
cd Backend
npm install
```

Copia el archivo de variables de entorno y completa los valores:

```bash
cp .env.example .env
```

### Pruebas

Ninguna toca la base de datos ni servicios externos, así que corren sin `.env`:

```bash
cd Backend && npm test     # API: validación, seguridad, rutas protegidas, vista previa al compartir
cd Frontend && npm test    # porciones, lista de compras, tarjetas, detalle de receta (Vitest + Testing Library)
```

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) corre las dos y el build del frontend en cada push y en cada PR hacia `main`.

<hr>

## Variables de Entorno

### Backend (`Backend/.env`)

| Variable | Descripción | Requerido |
|----------|-------------|-----------|
| `PORT` | Puerto del servidor (default: 3000) | No |
| `SUPABASE_URL` | URL del proyecto Supabase | Sí |
| `SUPABASE_ANON_KEY` | Anon key pública de Supabase | Sí |
| `SUPABASE_SERVICE_KEY` | Service role key (admin) | Sí |
| `JWT_SECRET` | Secreto para firmar JWT | Sí |
| `JWT_EXPIRES_IN` | Tiempo de expiración del token | No |
| `CLOUDINARY_CLOUD_NAME` | Cloud name de Cloudinary | Para imágenes |
| `CLOUDINARY_API_KEY` | API key de Cloudinary | Para imágenes |
| `CLOUDINARY_API_SECRET` | API secret de Cloudinary | Para imágenes |
| `BREVO_API_KEY` | Clave de la API de Brevo; si está, el correo sale por HTTPS y SMTP sobra | En Render gratis |
| `SMTP_HOST` | Servidor SMTP | Para emails sin Brevo |
| `SMTP_PORT` | Puerto SMTP | Para emails sin Brevo |
| `SMTP_USER` | Usuario SMTP | Para emails sin Brevo |
| `SMTP_PASS` | Contraseña SMTP | Para emails sin Brevo |
| `EMAIL_FROM` | Dirección from en emails | Para emails |
| `FRONTEND_URL` | URL del frontend (CORS) | Sí |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID | Para Google login |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret | Para Google login |
| `GOOGLE_CALLBACK_URL` | Google OAuth callback | Para Google login |
| `NODE_ENV` | `development` o `production` | No |
| `CORS_ORIGINS` | Orígenes extra permitidos, separados por coma | No |
| `TRUST_PROXY` | Saltos de proxy (p. ej. `1` en Render/Railway) para ver la IP real | En producción |

El servidor valida estas variables al arrancar y se detiene si falta alguna obligatoria. Sin un `GOOGLE_CLIENT_ID` real (termina en `.apps.googleusercontent.com`) el botón de Google se oculta.

### Frontend (`Frontend/.env`)

| Variable | Descripción |
|----------|-------------|
| `VITE_API_URL` | URL de la API en producción (en desarrollo se usa el proxy `/api`) |
| `VITE_PROXY_TARGET` | Destino del proxy de desarrollo (default `http://127.0.0.1:3000`) |

<hr>

## Base de Datos (Supabase)

Platty usa **Supabase Cloud** como base de datos PostgreSQL. Las migraciones se encuentran en `Backend/supabase/migrations/`.

### Migraciones

1. **`202606140001_create_tables.sql`** — Tablas principales: usuarios, categorías, recetas, ingredientes, pasos, imágenes, ratings, comentarios, favoritos, auditoría + vista `recetas_stats`
2. **`202606140002_functions.sql`** — Funciones RPC: `increment_token_version`, `get_monthly_counts`
3. **`202606160001_otp_verification.sql`** — Columnas OTP: `email_verified`, `otp_code`, `otp_expires`
4. **`202609110001_fix_recetas_stats_view.sql`** — Columnas faltantes en la vista `recetas_stats`
5. **`202611270001_security_hardening.sql`** — Activa RLS en todas las tablas, `security_invoker` en la vista, restringe las funciones al `service_role`, agrega `get_top_creators` e índices
6. **`202611280001_porciones.sql`** — Columna `porciones` (1 a 50, 4 por defecto) y la vista `recetas_stats` con ella
7. **`202611280002_lista_compras.sql`** — Tabla `lista_compras` (lista de compras de cada usuario)
8. **`202611290001_seguidores_notificaciones.sql`** — Tablas `seguidores` y `notificaciones`
9. **`202611290002_video_tiktok.sql`** — Agrega `tiktok` al tipo `video_tipo`

Todas son idempotentes: se pueden ejecutar más de una vez, en orden.

> **Aplica la migración 5 en tu proyecto de Supabase** (SQL Editor o `supabase db push`). Sin RLS, cualquiera con la anon key podía leer la tabla `usuarios` completa por la API REST de Supabase. El backend usa la service key y no se ve afectado. Si la migración aún no está aplicada, el dashboard cae a un conteo alternativo y sigue funcionando.
>
> La migración inicial siembra `admin@platty.app` con la contraseña `admin123`: cámbiala. El servidor avisa en cada arranque mientras siga siendo esa.

### Esquema

```
usuarios → recetas → recetas_imagenes
                   → recetas_ingredientes
                   → recetas_pasos
                   → ratings
                   → comentarios (anidados, 1 nivel)
                   → favoritos
auditoria (log de acciones)
```

### Vistas

- `recetas_stats`: Vista con métricas agregadas (rating promedio, total comentarios, favoritos, etc.)

<hr>

## Autenticación

Platty implementa tres sistemas de autenticación:

### 1. Registro Local + OTP
1. Usuario se registra con email, nombre y contraseña
2. Se envía un código numérico de 6 dígitos al correo
3. Usuario ingresa el código para verificar su cuenta
4. Solo se permiten correos de dominios conocidos (Gmail, Hotmail, Outlook, etc.)

### 2. Inicio de Sesión Local
- Login con email y contraseña
- Se verifica si el email está confirmado antes de permitir el acceso
- JWT con refresh token (24h / 7d); el frontend renueva la sesión sola al vencer el token
- Tras 5 códigos OTP fallidos el código se anula y hay que pedir otro
- Los tokens de recuperación se guardan como hash SHA-256

### 3. Google OAuth
- Login con un clic usando cuenta de Google
- No requiere verificación OTP (Google ya verificó el email)
- Crea el usuario automáticamente si no existe
- Actualiza el avatar si no tiene uno
- Los tokens vuelven en el fragmento de la URL (`#`), que no viaja a ningún servidor
- Una cuenta creada con Google puede fijar una contraseña desde Perfil > Seguridad

<hr>

## API Endpoints

### Autenticación

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/auth/register` | Registro (envía OTP) |
| `POST` | `/api/auth/verify-otp` | Verifica código OTP |
| `POST` | `/api/auth/resend-otp` | Reenvía código OTP |
| `POST` | `/api/auth/login` | Inicio de sesión |
| `POST` | `/api/auth/refresh` | Refrescar JWT |
| `GET` | `/api/auth/me` | Perfil del usuario autenticado |
| `GET` | `/api/auth/google` | Iniciar Google OAuth |
| `GET` | `/api/auth/google/callback` | Callback Google OAuth |
| `POST` | `/api/auth/forgot-password` | Solicitar recuperación |
| `POST` | `/api/auth/reset-password` | Restablecer contraseña |
| `GET` | `/api/auth/providers` | Proveedores de login disponibles |
| `GET` | `/api/health` | Salud del servicio (no toca la base) |

### Usuarios

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/users/profile` | Perfil propio |
| `PUT` | `/api/users/profile` | Actualizar perfil |
| `PUT` | `/api/users/avatar` | Actualizar avatar |
| `PUT` | `/api/users/password` | Cambiar contraseña |
| `POST` | `/api/users/deactivate` | Desactivar cuenta |
| `POST` | `/api/users/close-sessions` | Cerrar las demás sesiones |
| `DELETE` | `/api/users/account` | Eliminar cuenta (pide contraseña y `ELIMINAR`) |
| `GET` | `/api/users/:id/public` | Perfil público con estadísticas |

### Recetas

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/recipes` | Listar (paginado, filtros, búsqueda) |
| `GET` | `/api/recipes/:slug` | Detalle (con imágenes, pasos, ingredientes) |
| `GET` | `/api/recipes/user/:id` | Recetas por usuario |
| `POST` | `/api/recipes` | Crear (multipart) |
| `PUT` | `/api/recipes/:id` | Actualizar (`imagenes_conservar` indica qué fotos quedan) |
| `DELETE` | `/api/recipes/:id` | Eliminar |

### Interacciones

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET/POST` | `/api/comments` | Comentarios CRUD |
| `GET/POST` | `/api/ratings` | Calificaciones (1-5) |
| `GET/POST/DELETE` | `/api/favorites` | Favoritos |

### Administración

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/admin/dashboard` | Dashboard con métricas |
| CRUD | `/api/admin/users` | Gestión de usuarios (`PUT /:id/rol`, `PUT /:id/estado`) |
| CRUD | `/api/admin/recipes` | Gestión de recetas |
| CRUD | `/api/admin/categories` | Gestión de categorías |
| `GET` | `/api/admin/audit` | Log de auditoría |
| `GET` | `/api/admin/reports` | Reportes (Excel/PDF) |

<hr>

## Despliegue

### Desarrollo

```bash
# Terminal 1: Backend
cd Backend && npm run dev

# Terminal 2: Frontend
cd Frontend && npm run dev
```

El frontend corre en `http://localhost:5173` con proxy al backend en `http://127.0.0.1:3000`. Si ese puerto está ocupado (por ejemplo, por un contenedor de Docker), arranca el backend con `PORT=3099` y el frontend con `VITE_PROXY_TARGET=http://127.0.0.1:3099`.

### Producción (Render + Vercel)

El backend va en **Render** y el frontend en **Vercel**, ambos en su plan gratuito. Los dos se vuelven a publicar solos con cada push a `main`.

1. **Backend en Render:** *New → Blueprint* y elegir este repositorio. Render lee [`render.yaml`](render.yaml) y pide los secretos (Supabase, Cloudinary, correo). `JWT_SECRET` lo genera Render. Al terminar queda una URL como `https://platty-api.onrender.com`.
2. **Frontend en Vercel:** *Add New → Project*, este repositorio, **Root Directory: `Frontend`** y la variable `VITE_API_URL=https://platty-api.onrender.com/api`. [`Frontend/vercel.json`](Frontend/vercel.json) sirve la SPA y las cabeceras de seguridad.
3. **Cerrar el círculo:** en Render, `FRONTEND_URL` = la URL de Vercel (sin barra final). Sin eso, el backend rechaza las peticiones del frontend (CORS) y los enlaces de los correos apuntan mal.

**Correo:** el registro envía un código de verificación. Render gratis bloquea los puertos SMTP, así que en producción el correo sale por la API HTTPS de [Brevo](https://www.brevo.com) (gratis, 300 correos al día): `BREVO_API_KEY` es la clave de API y `EMAIL_FROM` un remitente verificado en Brevo. En desarrollo, sin `BREVO_API_KEY`, se usa SMTP: con Gmail, `SMTP_USER` es la cuenta y `SMTP_PASS` una [contraseña de aplicación](https://myaccount.google.com/apppasswords) (requiere verificación en dos pasos), nunca la contraseña normal.

**Plan gratuito de Render:** el backend se duerme tras 15 minutos sin visitas y tarda unos 50 s en despertar. La app lo despierta al abrirse; un monitor gratuito (UptimeRobot) que visite `/api/health` cada 10 minutos lo mantiene despierto, lo que también ayuda a que las vistas previas al compartir carguen a tiempo.

<hr>

## Contribución

1. Haz fork del proyecto
2. Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit a tus cambios (`git commit -m 'Agrega nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Abre un Pull Request

<hr>

## Licencia

Este proyecto está bajo la licencia MIT. Ver el archivo `LICENSE` para más detalles.

<hr>

<div align="center">
  <sub>Hecho con ❤️ por la comunidad Platty</sub>
  <br>
  <sub>Cocina, postea y saborea.</sub>
</div>
