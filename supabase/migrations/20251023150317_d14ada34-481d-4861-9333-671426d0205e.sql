-- Renombrar la columna profesor a profesor_id en la tabla cursos
ALTER TABLE public.cursos 
RENAME COLUMN profesor TO profesor_id;