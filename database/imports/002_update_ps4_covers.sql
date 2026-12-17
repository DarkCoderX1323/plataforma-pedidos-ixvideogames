-- Portadas de prueba para el lote inicial de PS4.
-- Las imágenes se enlazan desde Cibby (créditos de datos e imágenes a MobyGames).
-- Uso de evaluación visual: para producción, descargar/hostear assets con derechos o permiso.
-- Ejecutar después de 001_import_30_games_ps4.sql y 002_catalog_provenance.sql.

BEGIN;

UPDATE juegos_plataformas AS jp
SET portada_url = datos.portada_url,
    actualizado_en = NOW()
FROM (VALUES
  ('CUSA00606', 'https://media.cibby.app/games/13fa77ae-0881-4281-9124-01893442bcc6/media/b535d202-7ea3-4b7b-923d-fb9ceef3d212-ms228csj.jpg'), -- Assassin's Creed Unity
  ('CUSA00803', 'https://media.cibby.app/games/0b5c6aca-ae02-4ebc-a5d1-97e4aa21a3b6/media/0169ab9b-8fcc-4c6e-87ff-b4e96aed412d.jpg'), -- Call of Duty Advanced Warfare
  ('CUSA05969', 'https://media.cibby.app/games/7cab405f-76cf-41ba-9c99-43ced8dbb4ad/media/0f0390f6-82ee-446c-a22b-95bbef2c01d8.jpg'), -- Call of Duty WWII
  ('CUSA07399', 'https://media.cibby.app/user-submissions/asset/D3731BE1-96F3-4CA3-AF80-390B71A71EEA/front.jpg'), -- Crash Bandicoot N. Sane Trilogy
  ('CUSA16579', 'https://media.cibby.app/games/d17e9fc9-d546-4cb9-8047-71d61cff982b/media/b5a6051b-fc4e-465e-9bf3-f29125e267fb.jpg'), -- Cyberpunk 2077
  ('CUSA08966', 'https://media.cibby.app/games/35fbcf5d-39a2-439b-b4b0-390912cd96c5/media/0ee45f7c-495f-4374-aae5-d401b40d0602.jpg'), -- Days Gone
  ('CUSA12607', 'https://media.cibby.app/games/976f42d3-eed7-4a2b-84af-67797a36d8e9/media/05b1b673-4053-4644-8a1c-299bab7e5c20.jpg'), -- Death Stranding
  ('CUSA08344', 'https://media.cibby.app/games/2f2194cf-0251-403b-9529-839e49fef144/media/0d6130d9-85b1-4e83-8fe9-7273afc283cf.jpg'), -- Detroit Become Human
  ('CUSA00242', 'https://media.cibby.app/games/58a2bd69-879c-4d9e-8b0d-7993f39ef34c/media/cb918337-5570-4763-8d5c-977f96db8968.jpg'), -- Diablo III Reaper of Souls
  ('CUSA07187', 'https://media.cibby.app/user-submissions/DDE7B874-1721-4C4C-912A-D687001B93E9/front.jpg'), -- Final Fantasy VII Remake
  ('CUSA07412', 'https://media.cibby.app/games/08455427-581e-4230-b019-cbe336e80e2b/media/505a5bc3-60ea-4c16-b199-6787a2d48d54.jpg'), -- God of War
  ('CUSA00419', 'https://media.cibby.app/user-submissions/BD9B53FB-29D8-4ED6-B253-2B5BA02652CB/front.jpg'), -- Grand Theft Auto V
  ('CUSA00063', 'https://media.cibby.app/games/8623af51-4911-4804-8b7c-a6ba763960d7/media/3e3d8617-0373-4221-a341-9b007f270293.jpg'), -- LittleBigPlanet 3
  ('CUSA11994', 'https://media.cibby.app/user-submissions/AF7029BA-37BB-4257-9896-D799F5FE662E/front.jpg'), -- Marvel's Spider-Man
  ('CUSA01154', 'https://media.cibby.app/games/d929f55f-3230-49ab-8a0a-5c0a9af56924/media/5ac8484d-0f40-45e3-91c2-0f148e9ae274.jpg'), -- Metal Gear Solid V The Phantom Pain
  ('CUSA17419', 'https://media.cibby.app/games/1151cdef-69ed-4128-8277-1fb659b9e20e/media/310e26b1-38f4-4007-865e-ea65cbf61454.jpg'), -- Persona 5 Royal
  ('CUSA08519', 'https://media.cibby.app/games/6b07ef0e-a196-42b2-bc69-43569aeedeae/media/ac1ae243-c895-4dd1-8310-fcdae44cfd83.jpg'), -- Red Dead Redemption 2
  ('CUSA09171', 'https://media.cibby.app/games/c34b9a2b-9ed4-4a64-867d-8b303db0c6d3/media/8e020118-e420-4e20-ae99-dc07c80be405.jpg'), -- Resident Evil 2
  ('CUSA00556', 'https://media.cibby.app/games/7a8b9d89-5260-422a-9b81-8029161a6361/media/e46f7577-5e69-420a-a610-2846fc34f4f1.jpg'), -- The Last of Us Remastered
  ('CUSA00341', 'https://media.cibby.app/games/ae6b048d-44aa-4570-84cc-9285d7e418f3/media/19f53222-6838-464d-8e41-bdd4f7a6ac96.jpg'), -- Uncharted 4
  ('CUSA07737', 'https://media.cibby.app/games/21ba03d1-83d6-47ca-94e2-faf811132eb2/media/5abbfdd3-6864-431c-80dd-a8c11aa3b98a.jpg'), -- Uncharted The Lost Legacy
  ('CUSA00359', 'https://media.cibby.app/games/3f8bd3b7-1fbb-4674-94f6-b82f2bbda330/media/79a76f8c-c156-4783-8dd2-d902dfcfbca8.jpg'), -- Until Dawn
  ('CUSA00016', 'https://media.cibby.app/user-submissions/3F74E5E8-3223-41B9-9DF8-7DD3E42A4CE7/front.jpg'), -- Watch Dogs
  ('CUSA04459', 'https://media.cibby.app/games/051d9942-8b77-4058-94e5-8133a0dbccae/media/57ad2d36-2911-45cd-b2f3-99b1faec5caa.jpg'), -- Watch Dogs 2
  ('CUSA00004', 'https://media.cibby.app/games/e8f2492b-1bbe-40fb-9dbc-27519f73387a/media/d33f00e8-3dcc-4f6d-8884-2b0ebeda89f7.jpg') -- inFAMOUS Second Son
) AS datos(title_id, portada_url)
WHERE jp.title_id = datos.title_id
  AND jp.plataforma = 'PS4';

COMMIT;

-- Verificación: debe mostrar 25 portadas cargadas si los 30 registros fueron importados.
SELECT
  COUNT(*) AS total_ps4,
  COUNT(*) FILTER (WHERE portada_url IS NOT NULL AND portada_url <> '') AS con_portada,
  COUNT(*) FILTER (WHERE portada_url IS NULL OR portada_url = '') AS sin_portada
FROM juegos_plataformas
WHERE plataforma = 'PS4';

-- Identificar los registros que aún necesitan portada.
SELECT j.nombre, jp.title_id
FROM juegos_plataformas jp
JOIN juegos j ON j.id = jp.juego_id
WHERE jp.plataforma = 'PS4'
  AND (jp.portada_url IS NULL OR jp.portada_url = '')
ORDER BY j.nombre;
