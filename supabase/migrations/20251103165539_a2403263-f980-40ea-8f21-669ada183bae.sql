ALTER TABLE public.matriculas DROP CONSTRAINT IF EXISTS matriculas_id_curso_fkey;

-- Modificar la columna id_curso para que sea un array de UUIDs
ALTER TABLE public.matriculas 
ALTER COLUMN id_curso TYPE uuid[] USING CASE 
  WHEN id_curso IS NULL THEN NULL 
  ELSE ARRAY[id_curso] 
END;

-- Actualizar el comentario de la columna para documentar el cambio
COMMENT ON COLUMN public.matriculas.id_curso IS 'Array de IDs de cursos en los que está matriculado el estudiante';