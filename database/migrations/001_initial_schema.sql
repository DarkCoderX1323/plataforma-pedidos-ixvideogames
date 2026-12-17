-- IXVideoGames | Migración inicial PostgreSQL
-- Ejecutar una sola vez sobre la base de datos ixvideogames.
-- No contiene datos de catálogo: el lote inicial de juegos se importará después.
BEGIN;

CREATE TABLE IF NOT EXISTS roles (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre VARCHAR(40) NOT NULL UNIQUE,
  descripcion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usuarios (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  rol_id BIGINT NOT NULL REFERENCES roles(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  nombre VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  ultimo_acceso TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categorias (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  descripcion TEXT,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('juego', 'producto', 'ambos')),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS juegos (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  categoria_id BIGINT REFERENCES categorias(id) ON UPDATE RESTRICT ON DELETE SET NULL,
  nombre VARCHAR(180) NOT NULL,
  descripcion TEXT,
  desarrollador VARCHAR(160),
  publisher VARCHAR(160),
  anio_lanzamiento SMALLINT CHECK (anio_lanzamiento BETWEEN 1970 AND 2100),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_juegos_nombre UNIQUE (nombre)
);

CREATE TABLE IF NOT EXISTS juegos_plataformas (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  juego_id BIGINT NOT NULL REFERENCES juegos(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  plataforma VARCHAR(20) NOT NULL CHECK (plataforma IN ('PS3', 'PS4', 'XBOX360')),
  edicion VARCHAR(160),
  title_id VARCHAR(20),
  peso_base_mb INTEGER CHECK (peso_base_mb IS NULL OR peso_base_mb > 0),
  precio_base NUMERIC(10,2) NOT NULL CHECK (precio_base >= 0),
  portada_url TEXT,
  region VARCHAR(40),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  verificacion_estado VARCHAR(20) NOT NULL DEFAULT 'pendiente'
    CHECK (verificacion_estado IN ('pendiente', 'parcial', 'verificado')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_juego_plataforma_edicion UNIQUE (juego_id, plataforma, edicion),
  CONSTRAINT uq_plataforma_title_id UNIQUE (plataforma, title_id)
);

CREATE TABLE IF NOT EXISTS contenidos_adicionales (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  juego_plataforma_id BIGINT NOT NULL REFERENCES juegos_plataformas(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  nombre VARCHAR(180) NOT NULL,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('dlc', 'expansion', 'complemento_incluido')),
  peso_mb INTEGER CHECK (peso_mb IS NULL OR peso_mb >= 0),
  precio NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (precio >= 0),
  precio_incluido BOOLEAN NOT NULL DEFAULT FALSE,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_contenido_por_edicion UNIQUE (juego_plataforma_id, nombre)
);

CREATE TABLE IF NOT EXISTS productos (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  categoria_id BIGINT REFERENCES categorias(id) ON UPDATE RESTRICT ON DELETE SET NULL,
  nombre VARCHAR(180) NOT NULL,
  descripcion TEXT,
  precio NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
  stock INTEGER CHECK (stock IS NULL OR stock >= 0),
  imagen_url TEXT,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_productos_nombre UNIQUE (nombre)
);

CREATE TABLE IF NOT EXISTS configuracion_tarifas (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  plataforma VARCHAR(20) NOT NULL CHECK (plataforma IN ('PS3', 'PS4', 'XBOX360')),
  peso_min_mb INTEGER NOT NULL CHECK (peso_min_mb >= 0),
  peso_max_mb INTEGER CHECK (peso_max_mb IS NULL OR peso_max_mb > peso_min_mb),
  precio NUMERIC(10,2) NOT NULL CHECK (precio >= 0),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_tarifa_rango UNIQUE (plataforma, peso_min_mb)
);

CREATE TABLE IF NOT EXISTS pedidos (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  codigo VARCHAR(24) NOT NULL UNIQUE,
  nombre_cliente VARCHAR(120) NOT NULL,
  telefono_cliente VARCHAR(30) NOT NULL,
  email_cliente VARCHAR(255),
  espacio_libre_mb BIGINT NOT NULL CHECK (espacio_libre_mb > 0),
  peso_total_mb BIGINT NOT NULL DEFAULT 0 CHECK (peso_total_mb >= 0),
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  total NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente', 'contactado', 'confirmado', 'en_proceso', 'completado', 'cancelado')),
  notas_cliente TEXT,
  notas_admin TEXT,
  usuario_responsable_id BIGINT REFERENCES usuarios(id) ON UPDATE RESTRICT ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedido_juegos (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_id BIGINT NOT NULL REFERENCES pedidos(id) ON UPDATE RESTRICT ON DELETE CASCADE,
  juego_plataforma_id BIGINT NOT NULL REFERENCES juegos_plataformas(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  cantidad SMALLINT NOT NULL DEFAULT 1 CHECK (cantidad > 0),
  nombre_snapshot VARCHAR(180) NOT NULL,
  plataforma_snapshot VARCHAR(20) NOT NULL,
  peso_unitario_mb INTEGER NOT NULL CHECK (peso_unitario_mb >= 0),
  precio_unitario NUMERIC(10,2) NOT NULL CHECK (precio_unitario >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedido_contenidos (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_juego_id BIGINT NOT NULL REFERENCES pedido_juegos(id) ON UPDATE RESTRICT ON DELETE CASCADE,
  contenido_adicional_id BIGINT NOT NULL REFERENCES contenidos_adicionales(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  nombre_snapshot VARCHAR(180) NOT NULL,
  peso_mb INTEGER NOT NULL DEFAULT 0 CHECK (peso_mb >= 0),
  precio NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (precio >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_pedido_contenido UNIQUE (pedido_juego_id, contenido_adicional_id)
);

CREATE TABLE IF NOT EXISTS pedido_productos (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pedido_id BIGINT NOT NULL REFERENCES pedidos(id) ON UPDATE RESTRICT ON DELETE CASCADE,
  producto_id BIGINT NOT NULL REFERENCES productos(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  cantidad SMALLINT NOT NULL DEFAULT 1 CHECK (cantidad > 0),
  nombre_snapshot VARCHAR(180) NOT NULL,
  precio_unitario NUMERIC(10,2) NOT NULL CHECK (precio_unitario >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_juegos_categoria ON juegos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_juegos_plataformas_juego ON juegos_plataformas(juego_id);
CREATE INDEX IF NOT EXISTS idx_juegos_plataformas_plataforma_activo ON juegos_plataformas(plataforma, activo);
CREATE INDEX IF NOT EXISTS idx_contenidos_juego_plataforma ON contenidos_adicionales(juego_plataforma_id);
CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_estado_fecha ON pedidos(estado, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pedido_juegos_pedido ON pedido_juegos(pedido_id);
CREATE INDEX IF NOT EXISTS idx_pedido_productos_pedido ON pedido_productos(pedido_id);

INSERT INTO roles (nombre, descripcion) VALUES
  ('administrador', 'Acceso completo al sistema'),
  ('operador', 'Gestión operativa de pedidos y catálogo')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO categorias (nombre, descripcion, tipo) VALUES
  ('Acción', 'Juegos de acción y aventura', 'juego'),
  ('Aventura', 'Juegos de aventura y narrativa', 'juego'),
  ('RPG', 'Juegos de rol', 'juego'),
  ('Carreras', 'Juegos de conducción y carreras', 'juego'),
  ('Lucha', 'Juegos de lucha', 'juego'),
  ('Deportes', 'Juegos deportivos', 'juego'),
  ('Shooter', 'Juegos de disparos', 'juego'),
  ('Terror', 'Juegos de terror y supervivencia', 'juego'),
  ('Mandos', 'Mandos y controles', 'producto'),
  ('Audio', 'Audífonos y accesorios de audio', 'producto'),
  ('Almacenamiento', 'Discos y dispositivos de almacenamiento', 'producto'),
  ('Otros', 'Otros artículos', 'ambos')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO configuracion_tarifas (plataforma, peso_min_mb, peso_max_mb, precio) VALUES
  ('PS3', 0, NULL, 3.00),
  ('XBOX360', 0, NULL, 3.00),
  ('PS4', 0, 10000, 5.00),
  ('PS4', 10000, 25000, 6.00),
  ('PS4', 25000, 40000, 7.00),
  ('PS4', 40000, 60000, 8.00),
  ('PS4', 60000, 80000, 9.00),
  ('PS4', 80000, NULL, 10.00)
ON CONFLICT (plataforma, peso_min_mb) DO NOTHING;

COMMIT;
