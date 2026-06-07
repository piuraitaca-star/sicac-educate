-- Add sesiones_programadas column to cursos table
ALTER TABLE public.cursos ADD COLUMN sesiones_programadas integer DEFAULT 16;

-- Add comment for documentation
COMMENT ON COLUMN public.cursos.sesiones_programadas IS 'Total number of scheduled sessions for this course';