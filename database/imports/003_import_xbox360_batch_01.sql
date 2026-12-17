-- IXVideoGames | Lote Xbox 360 01
-- Ejecutar después de 001_initial_schema.sql y 002_catalog_provenance.sql.
-- Importación idempotente. Precio inicial XBOX360: S/ 3.00.
-- Pesos no confirmados: peso_base_mb queda NULL para no falsear el cálculo de espacio.
-- Portadas: se dejan NULL hasta contar con un enlace directo y verificable al arte de Xbox 360.
-- Budokai Tenkaichi 3 se excluye: no tuvo lanzamiento nativo oficial para Xbox 360.

BEGIN;

WITH lote (
  nombre, anio, desarrollador, publisher, title_id, categoria,
  peso_base_mb, peso_reportado_mb, confianza, precio, fuente, url_fuente, nota
) AS (
  VALUES
    (
      'Grand Theft Auto V', 2013, 'Rockstar North', 'Rockstar Games',
      '545408A7', 'Acción',
      NULL::INTEGER, NULL::INTEGER, 'Baja', 3.00,
      'ConsoleMods Wiki / Xbox 360 Title ID list',
      'https://consolemods.org/wiki/Xbox_360:List_of_Every_Xbox_360_Title_ID',
      'Title ID 545408A7. Peso de instalación de esta copia pendiente de verificar. Portada pendiente de URL directa.'
    ),
    (
      'Need for Speed: Most Wanted', 2005, 'EA Black Box', 'Electronic Arts',
      '454107D9', 'Carreras',
      NULL::INTEGER, NULL::INTEGER, 'Baja', 3.00,
      'ConsoleMods Wiki / Xbox 360 Title ID list',
      'https://consolemods.org/wiki/Xbox_360:List_of_Every_Xbox_360_Title_ID',
      'Versión original de 2005, no confundir con Most Wanted (2012), cuyo Title ID es 45410961. Peso pendiente. Portada de Xbox 360 localizada en MobyGames, falta URL directa verificable.'
    ),
    (
      'Pro Evolution Soccer 2018', 2017, 'PES Productions', 'Konami',
      '4A3007D3', 'Deportes',
      NULL::INTEGER, NULL::INTEGER, 'Media', 3.00,
      'ConsoleMods Wiki / Xbox 360 Title ID list',
      'https://consolemods.org/wiki/Xbox_360:List_of_Every_Xbox_360_Title_ID',
      'Title ID 4A3007D3 (variante Konami JO-2003). Peso de instalación pendiente de verificar. Portada pendiente de URL directa.'
    )
),
juegos_insertados AS (
  INSERT INTO juegos (nombre, desarrollador, publisher, anio_lanzamiento, categoria_id)
  SELECT l.nombre, l.desarrollador, l.publisher, l.anio, c.id
  FROM lote l
  LEFT JOIN categorias c ON c.nombre = l.categoria
  ON CONFLICT (nombre) DO UPDATE SET
    desarrollador = COALESCE(EXCLUDED.desarrollador, juegos.desarrollador),
    publisher = COALESCE(EXCLUDED.publisher, juegos.publisher),
    anio_lanzamiento = COALESCE(EXCLUDED.anio_lanzamiento, juegos.anio_lanzamiento),
    categoria_id = COALESCE(EXCLUDED.categoria_id, juegos.categoria_id),
    updated_at = NOW()
  RETURNING id, nombre
)
INSERT INTO juegos_plataformas (
  juego_id, plataforma, edicion, title_id, peso_base_mb, precio_base,
  portada_url, activo, verificacion_estado, peso_reportado_mb,
  fuente_peso, url_fuente_peso, confianza_dato, nota_importacion
)
SELECT
  ji.id, 'XBOX360', 'Edición estándar', l.title_id, l.peso_base_mb, l.precio,
  NULL, TRUE, 'parcial', l.peso_reportado_mb,
  l.fuente, l.url_fuente, l.confianza, l.nota
FROM lote l
JOIN juegos_insertados ji ON ji.nombre = l.nombre
ON CONFLICT (juego_id, plataforma, edicion) DO UPDATE SET
  title_id = EXCLUDED.title_id,
  peso_base_mb = EXCLUDED.peso_base_mb,
  precio_base = EXCLUDED.precio_base,
  portada_url = COALESCE(EXCLUDED.portada_url, juegos_plataformas.portada_url),
  peso_reportado_mb = EXCLUDED.peso_reportado_mb,
  fuente_peso = EXCLUDED.fuente_peso,
  url_fuente_peso = EXCLUDED.url_fuente_peso,
  confianza_dato = EXCLUDED.confianza_dato,
  nota_importacion = EXCLUDED.nota_importacion,
  verificacion_estado = EXCLUDED.verificacion_estado,
  updated_at = NOW();

COMMIT;

-- Verificación del lote: debe mostrar 3 registros Xbox 360.
SELECT
  j.nombre,
  jp.title_id,
  jp.plataforma,
  jp.peso_base_mb,
  jp.precio_base,
  jp.portada_url,
  jp.verificacion_estado,
  jp.confianza_dato
FROM juegos_plataformas jp
JOIN juegos j ON j.id = jp.juego_id
WHERE jp.plataforma = 'XBOX360'
  AND jp.title_id IN ('545408A7', '454107D9', '4A3007D3')
ORDER BY j.nombre;
