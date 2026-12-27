# Pedidos de invitados y servicios técnicos

## Alcance implementado

- El catálogo público consulta servicios activos desde `GET /api/orders/services`.
- El cliente puede formar un carrito con videojuegos, artículos y servicios técnicos sin iniciar sesión.
- El backend valida los identificadores y vuelve a consultar precios, disponibilidad y datos de catálogo en PostgreSQL.
- La creación del pedido y sus líneas se ejecuta dentro de una transacción.
- El panel administrativo muestra el desglose de videojuegos, artículos y servicios, permite cambiar el estado y abrir WhatsApp con el teléfono del cliente.
- Los servicios técnicos se pueden crear, editar y desactivar desde el panel.
- Los servicios configurados como cotización no se suman al total provisional del pedido.

## Preparación local

1. Actualizar la rama:
   ```bash
   git pull origin develop
   ```
2. Abrir pgAdmin y seleccionar la base `ixvideogames`.
3. Ejecutar una sola vez `database/migrations/004_guest_orders_services.sql`.
4. Iniciar el backend:
   ```bash
   cd backend
   npm install
   npm run dev
   ```
5. En otra terminal, iniciar el frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

La migración debe aplicarse también a la base de datos de producción antes de desplegar el backend/frontend que incluyen esta funcionalidad. No ejecutar la migración en una base distinta por error.

## Pruebas funcionales

### A. Servicios públicos
- Abrir `http://localhost:4000/api/orders/services`.
- Debe responder `200` y un objeto con `data` que incluya los servicios activos.

### B. Pedido de videojuegos y artículos
- Abrir la tienda.
- Agregar al carrito un juego activo y un artículo activo.
- Abrir el carrito, continuar con el pedido e introducir nombre y teléfono.
- Si se declara espacio libre, comprobar que sea suficiente para los juegos cuyo peso esté verificado.
- Confirmar.
- Debe responder `201` con un código `IXV-...`.

### C. Pedido de servicio técnico
- Agregar un servicio como Instalación RGH.
- Introducir nombre, teléfono y, si se conoce, modelo de consola, versión/dashboard y modificación actual.
- Confirmar.
- El pedido debe indicar que requiere cotización y no debe sumar un importe ficticio por ese servicio.

### D. Pedido mixto
- Agregar un videojuego, un artículo y un servicio.
- Confirmar una sola vez.
- El panel debe mostrar los tres grupos dentro del mismo código de pedido.

### E. Administración
- Iniciar sesión en `/admin`.
- Abrir Pedidos.
- Ver el desglose, los datos de contacto y las notas.
- Abrir WhatsApp y cambiar el estado.
- Abrir Servicios para crear, editar o desactivar un servicio.

## Reglas y limitaciones actuales

- No se requiere cuenta de cliente.
- No hay pago en línea ni reserva de cita automática.
- Los precios de cotización quedan fuera del total provisional hasta que el administrador acuerde el precio.
- Si algún juego no tiene peso operativo verificado, el pedido se registra con una nota interna para revisar el espacio antes de confirmarlo.
- El stock de artículos se valida al crear el pedido, pero no se descuenta ni se reserva automáticamente. La disponibilidad debe confirmarse antes de cerrar la venta.
- La normalización automática de WhatsApp antepone el código de Perú (51) si el cliente introduce un número de nueve dígitos. Para otros formatos se conserva el número limpiando caracteres no numéricos.
- La creación de pedidos está protegida por validaciones de entrada, consultas parametrizadas y transacción PostgreSQL. Antes de abrir el endpoint al público general conviene incorporar un mecanismo de limitación de solicitudes/antispam adecuado al entorno de despliegue.

## Comprobación técnica

El workflow de GitHub Actions del commit `6ddc5b6c88f505c4215d2748047876c8a66a9f4e` terminó correctamente para backend y frontend.
