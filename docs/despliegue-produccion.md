# Despliegue de IXVideoGames

## Arquitectura de producción

- Frontend: Vercel, raíz del proyecto `frontend`.
- API: Render, servicio definido en `render.yaml`, raíz `backend`.
- PostgreSQL: usar la base administrada existente (Neon u otro proveedor PostgreSQL). No apuntar producción a localhost.

## Preparación de Render

1. Crear un Web Service desde este repositorio y seleccionar la rama `develop` para el primer despliegue de pruebas.
2. Usar Blueprint si se desea aplicar `render.yaml`; alternativamente configurar:
   - Root Directory: `backend`
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
3. Configurar las variables:
   - `NODE_ENV=production`
   - `DATABASE_URL`: URL PostgreSQL de producción con SSL requerido por el proveedor.
   - `AUTH_SECRET`: secreto aleatorio de al menos 32 caracteres. Si se usa el Blueprint, Render lo genera.
   - `CORS_ORIGINS`: URL exacta del frontend Vercel, sin barra final. Se admiten varios orígenes separados por comas.
4. No copiar el `.env` local a Render ni subir secretos a GitHub.

## Preparación de Vercel

1. Importar el mismo repositorio y seleccionar `frontend` como Root Directory.
2. Framework: Vite.
3. Build Command: `npm run build`.
4. Output Directory: `dist`.
5. Crear variable de entorno para Production y Preview:
   - `VITE_API_URL`: URL pública de Render, por ejemplo `https://ixvideogames-api.onrender.com`, sin barra final.
6. Volver a desplegar después de guardar la variable.

El archivo `frontend/vercel.json` configura el fallback de rutas para que `/admin` cargue la aplicación SPA.

## Base de datos de producción: antes de abrir la tienda

1. Hacer backup de PostgreSQL.
2. Confirmar que la URL apunta a la base de producción correcta.
3. Ejecutar, en orden y solo si todavía no fueron aplicadas, las migraciones 001, 002, 003 y 004 disponibles en `database/migrations`.
4. Verificar `/api/health/database`. La respuesta debe indicar `status: "ok"` y `migrations.guestOrdersServices: true`.
5. Verificar `/api/orders/services` y que devuelve los servicios activos.

No ejecutar las migraciones a ciegas ni importar datos de prueba en producción.

## Crear el primer administrador

El despliegue no crea un usuario administrador automáticamente.

Desde la Shell del servicio de Render (o una terminal segura conectada a la base de producción), ejecutar `cd backend && npm run admin:create`. El script solicita correo, nombre y contraseña de forma interactiva, y crea o actualiza el usuario con rol administrador. Usa una contraseña única de al menos 15 caracteres. No habilitar un registro público de administradores ni compartir credenciales en chats o commits.

## Pruebas antes de publicar

- `GET /api/health` responde 200.
- `GET /api/health/database` responde 200 y confirma migraciones.
- `GET /api/catalog/games`, `/api/catalog/categories`, `/api/catalog/products` responden.
- `GET /api/orders/services` responde.
- Inicio de sesión administrativo funciona con cookies seguras.
- Un pedido de prueba se registra y aparece en el panel.
- Un usuario no autenticado no puede consultar ni modificar rutas `/api/admin`.
- Confirmar que los dominios de Vercel y Render coinciden exactamente con `CORS_ORIGINS` y `VITE_API_URL`.

## Importante

El primer despliegue debe tratarse como staging. No anunciar ni aceptar pedidos reales hasta verificar la base de producción, el usuario administrador, los permisos, el flujo de pedido y la política de respaldo.
