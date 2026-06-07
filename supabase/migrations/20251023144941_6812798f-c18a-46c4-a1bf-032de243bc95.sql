ALTER TABLE public.cursos ADD COLUMN IF NOT EXISTS profesor UUID REFERENCES auth.users(id);

-- Primero, actualizar la función get_teacher_courses para que filtre por profesor
DROP FUNCTION IF EXISTS public.get_teacher_courses(uuid);

CREATE OR REPLACE FUNCTION public.get_teacher_courses(teacher_id uuid)
RETURNS TABLE(curso_id uuid, curso_nombre text, curso_codigo text, estudiantes_count bigint)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    c.id as curso_id,
    c.nombre as curso_nombre,
    c.codigo as curso_codigo,
    COUNT(DISTINCT m.id_estudiante) as estudiantes_count
  FROM public.cursos c
  LEFT JOIN public.matriculas m ON c.id = m.id_curso AND m.estado = 'activo'
  WHERE c.profesor = teacher_id
  GROUP BY c.id, c.nombre, c.codigo
  ORDER BY c.nombre;
END;
$$;

-- Agregar política RLS para que profesores puedan ver sus propios cursos
DROP POLICY IF EXISTS "Profesores pueden ver sus cursos" ON public.cursos;
CREATE POLICY "Profesores pueden ver sus cursos" 
ON public.cursos 
FOR SELECT 
USING (profesor = auth.uid() OR get_user_role(auth.uid()) = 'gestion_academica'::user_role);

-- Asegurar que la política de inserción de asistencias permita a profesores insertar
DROP POLICY IF EXISTS "Profesores pueden crear asistencias" ON public.asistencias;
CREATE POLICY "Profesores pueden crear asistencias" 
ON public.asistencias 
FOR INSERT 
WITH CHECK (profesor_id = auth.uid() OR get_user_role(auth.uid()) = 'gestion_academica'::user_role);

-- Asegurar que profesores puedan eliminar sus propias asistencias (necesario para el update)
DROP POLICY IF EXISTS "Profesores pueden eliminar sus asistencias" ON public.asistencias;
CREATE POLICY "Profesores pueden eliminar sus asistencias" 
ON public.asistencias 
FOR DELETE 
USING (profesor_id = auth.uid() OR get_user_role(auth.uid()) = 'gestion_academica'::user_role);