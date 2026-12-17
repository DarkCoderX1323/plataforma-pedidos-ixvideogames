# Base de datos

IXVideoGames utiliza PostgreSQL como fuente de verdad para los datos de negocio.

## Configuración local

1. Instalar PostgreSQL.
2. Crear una base de datos llamada `ixvideogames`.
3. Configurar `DATABASE_URL` en `backend/.env`.

Ejemplo local:

```env
DATABASE_URL=postgresql://postgres:TU_PASSWORD@localhost:5432/ixvideogames
```

No guardar contraseñas reales en Git ni compartir archivos `.env`.

## Migración inicial

La estructura definitiva se encuentra en:

`database/migrations/001_initial_schema.sql`

Ejecutar el archivo una sola vez contra la base de datos `ixvideogames`, desde pgAdmin (Query Tool) o con:

```bash
psql "$DATABASE_URL" -f database/migrations/001_initial_schema.sql
```

La migración crea roles, usuarios, categorías, catálogo de juegos por plataforma, DLC, productos, tarifas y pedidos con sus detalles. Incluye índices y restricciones para proteger la integridad referencial.

La migración es transaccional y utiliza `IF NOT EXISTS` / `ON CONFLICT` para poder repetirse sin duplicar los datos semilla. No crea un usuario administrador ni asigna contraseñas: el primer administrador se creará mediante un flujo seguro de configuración, nunca con credenciales predeterminadas.

## Verificación

Con el backend iniciado, consultar:

```
GET http://localhost:4000/api/health/database
```

La respuesta será `200` cuando PostgreSQL esté accesible y `503` si la conexión no está configurada o falla.

## Modelo de datos

- `juegos`: identidad general del videojuego.
- `juegos_plataformas`: edición comercializable por plataforma, con peso base, precio, portada y Title ID/CUSA.
- `contenidos_adicionales`: DLC, expansiones y complementos incluidos, con peso y precio propios.
- `productos`: artículos misceláneos.
- `pedidos`, `pedido_juegos`, `pedido_contenidos` y `pedido_productos`: pedidos de clientes invitados y sus líneas.
- `roles` y `usuarios`: acceso administrativo; los clientes no necesitan registrarse.
- `configuracion_tarifas`: tarifas iniciales acordadas por plataforma y rango de peso.

Los pesos se almacenan en MB. El backend deberá recalcular peso y total del pedido antes de persistirlo; los valores enviados por el navegador no se consideran confiables.
