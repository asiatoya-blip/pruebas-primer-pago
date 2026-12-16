CREATE TABLE IF NOT EXISTS tareas (
  sesion TEXT NOT NULL,
  posicion INTEGER NOT NULL,
  completo TEXT NOT NULL,
  datos TEXT NOT NULL,
  recibido TEXT NOT NULL,
  PRIMARY KEY (sesion, posicion)
);
