# Base de datos

IXVideoGames utilizará PostgreSQL como fuente de verdad para los datos de negocio.

## Configuración local

1. Instalar PostgreSQL.
2. Crear una base de datos llamada `ixvideogames`.
3. Configurar `DATABASE_URL` en `backend/.env`.

Ejemplo local:

```env
DATABASE_URL=postgresql://postgres:TU_PASSWORD@localhost:5432/ixvideogames
```

No guardar contraseñas reales en Git ni compartir archivos `.env`.

## Verificación

Con el backend iniciado, consultar:

```
GET http://localhost:4000/api/health/database
```

La respuesta será `200` cuando PostgreSQL esté accesible y `503` si la conexión no está configurada o falla.

## Modelo de datos

El esquema relacional y sus migraciones se definirán después de confirmar el flujo de pedidos y las reglas de negocio. No se crearán tablas prematuramente para evitar tener que rehacer relaciones y restricciones.
