# IXVideoGames

Plataforma web para consultar videojuegos y artículos relacionados, gestionar pedidos y administrar las operaciones del catálogo.

## Estado actual

Se ha creado la estructura inicial del frontend y backend, junto con un endpoint de comprobación de salud para validar la comunicación entre ambos.

## Tecnologías

- **Frontend:** React, Vite y TypeScript.
- **Backend:** Node.js, Express y TypeScript.
- **Validación:** Zod.
- **Base de datos prevista:** PostgreSQL.

## Estructura

- `frontend/`: aplicación cliente.
- `backend/`: API REST.
- `database/`: scripts y esquema de PostgreSQL.
- `docs/`: documentación técnica.

## Requisitos

- Node.js 22 o superior.
- npm.
- PostgreSQL (se configurará en la siguiente etapa).

## Ejecución local

### 1. Backend

```bash
cd backend
npm install
```

Copia `.env.example` como `.env` y ajusta sus valores. Después:

```bash
npm run dev
```

La API estará disponible en `http://localhost:4000`. El endpoint inicial es:

```
GET http://localhost:4000/api/health
```

### 2. Frontend

En otra terminal:

```bash
cd frontend
npm install
```

Copia `.env.example` como `.env` si necesitas cambiar la URL de la API. Después:

```bash
npm run dev
```

Vite mostrará la dirección local, normalmente `http://localhost:5173`.

## Ramas

- `main`: versión estable.
- `develop`: integración y desarrollo.
- `feature/*`: nuevas funcionalidades.
- `fix/*`: correcciones.

## Arquitectura

Consulta [docs/architecture.md](docs/architecture.md).

## Nota sobre persistencia

Los datos de negocio deberán persistirse en PostgreSQL desde el backend. El almacenamiento del navegador no será utilizado como sustituto de la base de datos.
