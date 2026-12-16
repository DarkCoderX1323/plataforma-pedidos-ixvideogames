# Arquitectura inicial

## Objetivo

Construir una plataforma web para consultar videojuegos y artículos, gestionar solicitudes de pedido y administrar el catálogo y las operaciones.

## Tecnologías

- Frontend: React, Vite y TypeScript.
- Backend: Node.js, Express y TypeScript.
- Persistencia: PostgreSQL mediante el controlador `pg` (se incorporará al implementar la capa de datos).
- Validación: Zod.
- API: REST.

## Separación de responsabilidades

El backend seguirá el flujo:

`Routes → Controllers → Services → Repositories → PostgreSQL`

- **Routes:** definen los endpoints.
- **Controllers:** reciben solicitudes HTTP y construyen respuestas.
- **Services:** contienen las reglas de negocio.
- **Repositories:** encapsulan las consultas y operaciones de persistencia.
- **PostgreSQL:** almacena los datos permanentes.

## Principios

1. La base de datos será la fuente de verdad para usuarios, productos y pedidos.
2. El frontend no almacenará operaciones de negocio como sustituto de la persistencia.
3. Las credenciales y secretos se mantendrán en variables de entorno.
4. Las rutas protegidas y los permisos se validarán en el backend.
5. Se mantendrán separadas las configuraciones de desarrollo y producción.

## Alcance funcional pendiente de confirmar

Antes de definir el modelo de datos y los flujos definitivos, se deberá cerrar el proceso de compra/pedido: carrito con pago, solicitud de cotización/reserva, o un flujo híbrido.
