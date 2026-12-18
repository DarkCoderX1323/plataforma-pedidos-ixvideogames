-- IXVideoGames | Servicios técnicos y pedidos de invitados
-- Ejecutar una sola vez después de las migraciones anteriores.

BEGIN;

ALTER TABLE pedidos
  ALTER COLUMN espacio_libre_mb DROP NOT NULL;

CREATE TABLE IF NOT EXISTS servicios (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre VARCHAR(160) NOT NULL UNIQUE,
  plataforma VARCHAR(20) NOT NULL CHECK (plataforma IN ('PS3','PS4','XBOX360')),
  descripcion TEXT,
  modalidad VARCHAR(20) NOT NULL DEFAULT 'cotizacion'
    CHECK (modalidad IN ('precio_fijo','cotizacion')),
  precio NUMERIC(10,2) CHECK (precio IS NULL OR precio >= 0),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((modalidad = 'cotizacion' AND precio IS NULL) OR modalidad = 'precio_fijo')
);

CREATE TABLE IF NOT EXISTS pedido_servicios (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_id BIGINT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  servicio_id BIGINT NOT NULL REFERENCES servicios(id) ON DELETE RESTRICT,
  nombre_snapshot VARCHAR(160) NOT NULL,
  plataforma_snapshot VARCHAR(20) NOT NULL,
  precio_unitario NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (precio_unitario >= 0),
  modalidad_snapshot VARCHAR(20) NOT NULL,
  modelo_consola VARCHAR(120),
  version_sistema VARCHAR(120),
  modificacion_actual VARCHAR(160),
  descripcion_cliente TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pedido_servicios_pedido ON pedido_servicios(pedido_id);
CREATE INDEX IF NOT EXISTS idx_servicios_activo ON servicios(activo, plataforma);

INSERT INTO servicios (nombre, plataforma, descripcion, modalidad, precio)
VALUES
 ('Diagnóstico de consola', 'XBOX360', 'Revisión de modelo, placa y estado general para determinar opciones de modificación.', 'cotizacion', NULL),
 ('Instalación RGH', 'XBOX360', 'Solicitud de instalación o revisión de modificación RGH. Compatibilidad y precio sujetos a diagnóstico.', 'cotizacion', NULL),
 ('Flasheo de lector', 'XBOX360', 'Consulta de compatibilidad y servicio de modificación de lector.', 'cotizacion', NULL),
 ('Actualización de dashboard', 'XBOX360', 'Actualización y configuración de dashboard compatible.', 'cotizacion', NULL),
 ('Instalación y configuración de Aurora', 'XBOX360', 'Instalación y configuración del dashboard alternativo Aurora.', 'cotizacion', NULL),
 ('Instalación o configuración de HEN', 'PS3', 'Revisión de compatibilidad e instalación/configuración de HEN.', 'cotizacion', NULL),
 ('Instalación o configuración de CFW', 'PS3', 'Revisión de compatibilidad e instalación/configuración de firmware personalizado.', 'cotizacion', NULL),
 ('Diagnóstico y configuración', 'PS4', 'Consulta técnica y revisión de compatibilidad de la consola.', 'cotizacion', NULL)
ON CONFLICT (nombre) DO NOTHING;

COMMIT;
