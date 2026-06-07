-- Eliminar restricción actual que solo permite códigos únicos
ALTER TABLE public.cursos DROP CONSTRAINT cursos_codigo_key;

-- Crear nueva restricción compuesta: código único por período
ALTER TABLE public.cursos ADD CONSTRAINT cursos_codigo_ciclo_key UNIQUE (codigo, ciclo);