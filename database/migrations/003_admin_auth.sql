-- IXVideoGames | Autenticación y control administrativo
BEGIN;
CREATE INDEX IF NOT EXISTS idx_usuarios_email_activo ON usuarios (LOWER(email)) WHERE activo = TRUE;
COMMIT;
