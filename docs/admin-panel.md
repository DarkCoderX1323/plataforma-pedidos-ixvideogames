# Panel administrativo

## Preparación local

1. Actualiza la rama `develop`.
2. Ejecuta la migración `database/migrations/003_admin_auth.sql` en la base de datos `ixvideogames`.
3. Configura `AUTH_SECRET` en `backend/.env`. Debe ser un valor aleatorio de al menos 32 caracteres y nunca debe subirse al repositorio.
4. Crea el primer administrador desde la carpeta `backend`:

```bash
npm run admin:create
```

El script solicita correo, nombre y contraseña (mínimo 15 caracteres). La contraseña se guarda con scrypt y salt aleatorio.

## Ejecución

Terminal 1:

```bash
cd backend
npm run dev
```

Terminal 2:

```bash
cd frontend
npm run dev
```

Abre `http://localhost:5173/admin`.

## Variables de producción

Configura en el servicio backend:
- `DATABASE_URL`
- `AUTH_SECRET` (secreto aleatorio único, mínimo 32 caracteres)
- `NODE_ENV=production`
- `CORS_ORIGIN` con el origen exacto del frontend publicado.

El frontend y backend publicados deben usar HTTPS para que el navegador acepte la cookie de sesión segura.

## API administrativa disponible

Todas las rutas bajo `/api/admin` requieren sesión válida y rol `administrador`.

- `GET /dashboard`
- CRUD parcial de videojuegos y artículos
- CRUD de categorías
- Gestión de contenidos adicionales
- Gestión de tarifas
- Consulta y actualización de estados de pedidos
- Consulta y actualización de usuarios y roles

Las desactivaciones son lógicas: no borran los registros históricos.
