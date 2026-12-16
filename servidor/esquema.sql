CREATE TABLE IF NOT EXISTS tareas (
  sesion TEXT NOT NULL,
  posicion INTEGER NOT NULL,
  completo TEXT NOT NULL,
  datos TEXT NOT NULL,
  recibido TEXT NOT NULL,
  PRIMARY KEY (sesion, posicion)
);
CREATE TABLE IF NOT EXISTS usuarios (
  usuario TEXT PRIMARY KEY,
  sal TEXT NOT NULL,
  huella TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS accesos (
  token TEXT PRIMARY KEY,
  usuario TEXT NOT NULL,
  vence INTEGER NOT NULL
);
