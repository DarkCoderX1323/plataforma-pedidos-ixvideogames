-- IXVideoGames | Migración 002: trazabilidad del catálogo
BEGIN;

ALTER TABLE juegos_plataformas
  ADD COLUMN IF NOT EXISTS peso_reportado_mb INTEGER
    CHECK (peso_reportado_mb IS NULL OR peso_reportado_mb > 0),
  ADD COLUMN IF NOT EXISTS fuente_peso TEXT,
  ADD COLUMN IF NOT EXISTS url_fuente_peso TEXT,
  ADD COLUMN IF NOT EXISTS confianza_dato VARCHAR(12)
    CHECK (confianza_dato IS NULL OR confianza_dato IN ('Alta', 'Media', 'Baja')),
  ADD COLUMN IF NOT EXISTS nota_importacion TEXT;

COMMIT;
