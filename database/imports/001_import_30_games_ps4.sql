-- IXVideoGames | Importación inicial de 30 videojuegos PS4
-- Ejecutar después de 001_initial_schema.sql y 002_catalog_provenance.sql.
-- Importación idempotente. Los pesos de confianza Baja se dejan NULL en peso_base_mb.
-- Los pesos reportados se conservan como referencia, no como dato operativo confirmado.
BEGIN;

WITH lote (
  nombre, anio, desarrollador, title_id, peso_base_mb, peso_reportado_mb,
  confianza, precio, categoria, fuente, url_fuente, nota
) AS (
VALUES
  ('Grand Theft Auto V', 2014, 'Rockstar North', 'CUSA00419', 58400, 58400, 'Alta', 8, 'Acción', 'ktlg.ee', 'https://games.ktlg.ee/ps4/', 'Sin DLC desglosados en este lote; revisar edición'),
  ('The Last of Us Remastered', 2014, 'Naughty Dog', 'CUSA00556', 43900, 43900, 'Alta', 8, 'Aventura', 'ktlg.ee', 'https://games.ktlg.ee/ps4/page/2/', 'Sin DLC de pago identificados'),
  ('Call of Duty: Advanced Warfare', 2014, 'Sledgehammer Games', 'CUSA00803', 39000, 39000, 'Media', 7, 'Shooter', 'ktlg.ee', 'https://games.ktlg.ee/ps4/', 'DLC no incluidos; verificar edición'),
  ('inFAMOUS: Second Son', 2014, 'Sucker Punch Productions', 'CUSA00004', 22200, 22200, 'Media', 6, 'Acción', 'PS4 Developer Wiki', 'https://www.psdevwiki.com/ps4/Game_Titles', 'First Light es producto separado'),
  ('LittleBigPlanet 3', 2014, 'Sumo Digital', 'CUSA00063', 15700, 15700, 'Alta', 6, 'Otros', 'ktlg.ee', 'https://games.ktlg.ee/ps4/', 'Contenido adicional no incluido'),
  ('Star Wars Battlefront', 2015, 'EA DICE', 'CUSA00640', 17610, 17610, 'Media', 6, 'Shooter', 'Scribd (fuente secundaria)', 'https://www.scribd.com/document/652041610/CPALXXXXX', 'Tamaño de paquete reportado; verificar instalación'),
  ('Until Dawn', 2015, 'Supermassive Games', 'CUSA00359', NULL, 12300, 'Baja', 6, 'Terror', 'ktlg.ee (referencia secundaria)', 'https://games.ktlg.ee/ps4/page/2/', 'Peso base pendiente de confirmar por edición'),
  ('Metal Gear Solid V: The Phantom Pain', 2015, 'Kojima Productions', 'CUSA01154', 25120, 25120, 'Media', 7, 'Acción', 'Scribd (fuente secundaria)', 'https://www.scribd.com/document/652041610/CPALXXXXX', 'Peso de paquete; verificar si incluye actualización'),
  ('Uncharted 4: A Thief''s End', 2016, 'Naughty Dog', 'CUSA00341', 44100, 44100, 'Alta', 8, 'Aventura', 'PS4 Developer Wiki', 'https://www.psdevwiki.com/ps4/Game_Titles', 'Sin DLC de pago identificados'),
  ('Call of Duty: WWII', 2017, 'Sledgehammer Games', 'CUSA05969', 52820, 52820, 'Media', 8, 'Shooter', 'PS4 Developer Wiki', 'https://www.psdevwiki.com/ps4/Game_Titles', 'Revisar variación regional y actualizaciones'),
  ('Gran Turismo Sport', 2017, 'Polyphony Digital', 'CUSA03220', 40000, 40000, 'Media', 7, 'Carreras', 'PS4 Developer Wiki', 'https://www.psdevwiki.com/ps4/Game_Titles', 'La instalación puede crecer con actualizaciones'),
  ('Uncharted: The Lost Legacy', 2017, 'Naughty Dog', 'CUSA07737', 46010, 46010, 'Alta', 8, 'Aventura', 'PS4 Developer Wiki', 'https://www.psdevwiki.com/ps4/Game_Titles', 'Sin DLC de pago identificados'),
  ('Crash Bandicoot N. Sane Trilogy', 2017, 'Vicarious Visions', 'CUSA07399', 21200, 21200, 'Alta', 6, 'Otros', 'ktlg.ee', 'https://games.ktlg.ee/ps4/', 'Compilación/remaster de trilogía'),
  ('Marvel''s Spider-Man', 2018, 'Insomniac Games', 'CUSA11994', 45300, 45300, 'Media', 8, 'Acción', 'PSDropZone (fuente secundaria)', 'https://psdropzone.com/', 'DLC The City That Never Sleeps se vende aparte'),
  ('God of War', 2018, 'Santa Monica Studio', 'CUSA07412', 35800, 35800, 'Alta', 7, 'Acción', 'ktlg.ee', 'https://games.ktlg.ee/ps4/', 'Sin DLC de pago identificados'),
  ('Detroit: Become Human', 2018, 'Quantic Dream', 'CUSA08344', NULL, 26700, 'Baja', 7, 'Aventura', 'ktlg.ee (referencia secundaria)', 'https://games.ktlg.ee/ps4/page/2/', 'Peso referencial; confirmar edición'),
  ('Days Gone', 2019, 'Bend Studio', 'CUSA08966', NULL, 60000, 'Baja', 8, 'Acción', 'Estimación de referencia', 'https://www.psdevwiki.com/ps4/Game_Titles', 'Peso base no confirmado; no usar para cálculo de espacio'),
  ('Death Stranding', 2019, 'Kojima Productions', 'CUSA12607', NULL, 55000, 'Baja', 8, 'Aventura', 'Identidad CUSA; tamaño pendiente', 'https://www.psdevwiki.com/ps4/Game_Titles', 'Peso base no confirmado; no usar para cálculo de espacio'),
  ('Persona 5 Royal', 2019, 'Atlus', 'CUSA17419', NULL, 30000, 'Baja', 7, 'RPG', 'Referencia de catálogo', 'https://www.playstation.com/', 'CUSA y peso requieren validación regional'),
  ('Final Fantasy VII Remake', 2020, 'Square Enix', 'CUSA07187', NULL, 81300, 'Baja', 10, 'RPG', 'Referencia secundaria de catálogo', 'https://www.playstation.com/', 'No asumir paquete reportado = instalación base'),
  ('Cyberpunk 2077', 2020, 'CD Projekt Red', 'CUSA16579', NULL, 59000, 'Baja', 8, 'RPG', 'Identidad de título; datos técnicos por región', 'https://www.playstation.com/', 'CUSA y peso requieren confirmación regional'),
  ('Red Dead Redemption 2', 2018, 'Rockstar Studios', 'CUSA08519', 98600, 98600, 'Media', 10, 'Acción', 'Scribd (fuente secundaria)', 'https://www.scribd.com/document/928685323/Game-Ps4-Hen', 'Tamaño puede variar con actualizaciones'),
  ('Resident Evil 2', 2019, 'Capcom', 'CUSA09171', 23300, 23300, 'Media', 6, 'Terror', 'Scribd (fuente secundaria)', 'https://www.scribd.com/document/928685323/Game-Ps4-Hen', 'Peso reportado para versión base'),
  ('Resident Evil 3', 2020, 'Capcom', 'CUSA14123', 21600, 21600, 'Media', 6, 'Terror', 'Scribd (fuente secundaria)', 'https://www.scribd.com/document/928685323/Game-Ps4-Hen', 'Confirmar Title ID regional'),
  ('Assassin''s Creed Origins', 2017, 'Ubisoft Montreal', 'CUSA05625', 39500, 39500, 'Alta', 7, 'RPG', 'PS4 Developer Wiki', 'https://www.psdevwiki.com/ps4/Game_Titles', 'DLC no incluidos en precio base'),
  ('Assassin''s Creed Unity', 2014, 'Ubisoft Montreal', 'CUSA00606', 48700, 48700, 'Alta', 8, 'Acción', 'ktlg.ee', 'https://games.ktlg.ee/ps4/', 'DLC no incluidos en precio base'),
  ('Watch Dogs', 2014, 'Ubisoft Montreal', 'CUSA00016', 20400, 20400, 'Alta', 6, 'Acción', 'PS4 Developer Wiki', 'https://www.psdevwiki.com/ps4/Game_Titles', 'DLC no incluidos en precio base'),
  ('Watch Dogs 2', 2016, 'Ubisoft Montreal', 'CUSA04459', 24700, 24700, 'Alta', 6, 'Acción', 'PS4 Developer Wiki', 'https://www.psdevwiki.com/ps4/Game_Titles', 'DLC no incluidos en precio base'),
  ('Ride 4', 2020, 'Milestone', 'CUSA20488', 13600, 13600, 'Media', 6, 'Carreras', 'Scribd (fuente secundaria)', 'https://www.scribd.com/document/909404534/PS4-MOI', 'Tamaño v1.00 reportado; actualizaciones pueden aumentarlo'),
  ('Diablo III: Reaper of Souls – Ultimate Evil Edition', 2014, 'Blizzard Entertainment', 'CUSA00242', 27800, 27800, 'Alta', 7, 'RPG', 'ktlg.ee', 'https://games.ktlg.ee/ps4/', 'CUSA indicado por el inventario del usuario')
),
insertar_juegos AS (
  INSERT INTO juegos (nombre, desarrollador, anio_lanzamiento, categoria_id)
  SELECT
    l.nombre, l.desarrollador, l.anio,
    c.id
  FROM lote l
  LEFT JOIN categorias c ON c.nombre = l.categoria
  ON CONFLICT (nombre) DO UPDATE SET
    desarrollador = COALESCE(EXCLUDED.desarrollador, juegos.desarrollador),
    anio_lanzamiento = COALESCE(EXCLUDED.anio_lanzamiento, juegos.anio_lanzamiento),
    categoria_id = COALESCE(EXCLUDED.categoria_id, juegos.categoria_id),
    updated_at = NOW()
  RETURNING id, nombre
)
INSERT INTO juegos_plataformas (
  juego_id, plataforma, edicion, title_id, peso_base_mb, peso_reportado_mb,
  precio_base, fuente_peso, url_fuente_peso, confianza_dato, nota_importacion,
  activo, verificacion_estado
)
SELECT
  j.id, 'PS4', 'Edición estándar', l.title_id, l.peso_base_mb, l.peso_reportado_mb,
  l.precio, l.fuente, l.url_fuente, l.confianza, l.nota,
  TRUE,
  'parcial'
FROM lote l
JOIN insertar_juegos j ON j.nombre = l.nombre
ON CONFLICT (juego_id, plataforma, edicion) DO UPDATE SET
  title_id = EXCLUDED.title_id,
  peso_base_mb = EXCLUDED.peso_base_mb,
  peso_reportado_mb = EXCLUDED.peso_reportado_mb,
  precio_base = EXCLUDED.precio_base,
  fuente_peso = EXCLUDED.fuente_peso,
  url_fuente_peso = EXCLUDED.url_fuente_peso,
  confianza_dato = EXCLUDED.confianza_dato,
  nota_importacion = EXCLUDED.nota_importacion,
  verificacion_estado = EXCLUDED.verificacion_estado,
  updated_at = NOW();

COMMIT;

-- Resultado esperado: 30 juegos y 30 versiones PS4.
SELECT COUNT(*) AS juegos_del_lote
FROM juegos
WHERE nombre IN (SELECT nombre FROM (VALUES
  ('Grand Theft Auto V'),
  ('The Last of Us Remastered'),
  ('Call of Duty: Advanced Warfare'),
  ('inFAMOUS: Second Son'),
  ('LittleBigPlanet 3'),
  ('Star Wars Battlefront'),
  ('Until Dawn'),
  ('Metal Gear Solid V: The Phantom Pain'),
  ('Uncharted 4: A Thief''s End'),
  ('Call of Duty: WWII'),
  ('Gran Turismo Sport'),
  ('Uncharted: The Lost Legacy'),
  ('Crash Bandicoot N. Sane Trilogy'),
  ('Marvel''s Spider-Man'),
  ('God of War'),
  ('Detroit: Become Human'),
  ('Days Gone'),
  ('Death Stranding'),
  ('Persona 5 Royal'),
  ('Final Fantasy VII Remake'),
  ('Cyberpunk 2077'),
  ('Red Dead Redemption 2'),
  ('Resident Evil 2'),
  ('Resident Evil 3'),
  ('Assassin''s Creed Origins'),
  ('Assassin''s Creed Unity'),
  ('Watch Dogs'),
  ('Watch Dogs 2'),
  ('Ride 4'),
  ('Diablo III: Reaper of Souls – Ultimate Evil Edition')
) AS nombres(nombre));

SELECT COUNT(*) AS versiones_ps4_del_lote
FROM juegos_plataformas jp
JOIN juegos j ON j.id = jp.juego_id
WHERE jp.plataforma = 'PS4'
  AND j.nombre IN (SELECT nombre FROM (VALUES
  ('Grand Theft Auto V'),
  ('The Last of Us Remastered'),
  ('Call of Duty: Advanced Warfare'),
  ('inFAMOUS: Second Son'),
  ('LittleBigPlanet 3'),
  ('Star Wars Battlefront'),
  ('Until Dawn'),
  ('Metal Gear Solid V: The Phantom Pain'),
  ('Uncharted 4: A Thief''s End'),
  ('Call of Duty: WWII'),
  ('Gran Turismo Sport'),
  ('Uncharted: The Lost Legacy'),
  ('Crash Bandicoot N. Sane Trilogy'),
  ('Marvel''s Spider-Man'),
  ('God of War'),
  ('Detroit: Become Human'),
  ('Days Gone'),
  ('Death Stranding'),
  ('Persona 5 Royal'),
  ('Final Fantasy VII Remake'),
  ('Cyberpunk 2077'),
  ('Red Dead Redemption 2'),
  ('Resident Evil 2'),
  ('Resident Evil 3'),
  ('Assassin''s Creed Origins'),
  ('Assassin''s Creed Unity'),
  ('Watch Dogs'),
  ('Watch Dogs 2'),
  ('Ride 4'),
  ('Diablo III: Reaper of Souls – Ultimate Evil Edition')
) AS nombres(nombre));

SELECT j.nombre, jp.title_id, jp.peso_base_mb, jp.peso_reportado_mb,
       jp.confianza_dato, jp.precio_base, jp.verificacion_estado
FROM juegos_plataformas jp
JOIN juegos j ON j.id = jp.juego_id
WHERE jp.plataforma = 'PS4'
ORDER BY j.nombre;
