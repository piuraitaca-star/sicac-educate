-- Crear enum para los estados de asistencia
CREATE TYPE public.attendance_status AS ENUM ('presente', 'ausente', 'ausente_justificado', 'ausente_injustificado');

-- Actualizar tabla asistencias para usar el nuevo enum
ALTER TABLE public.asistencias 
DROP COLUMN IF EXISTS presente,
ADD COLUMN IF NOT EXISTS estado public.attendance_status NOT NULL DEFAULT 'ausente';

-- Agregar índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_asistencias_fecha ON public.asistencias(fecha);
CREATE INDEX IF NOT EXISTS idx_asistencias_profesor_curso ON public.asistencias(profesor_id, id_curso);

-- Función para obtener métricas de asistencia promedio
CREATE OR REPLACE FUNCTION public.get_attendance_average(teacher_id uuid)
RETURNS DECIMAL AS $$
BEGIN
  RETURN (
    SELECT COALESCE(
      ROUND(
        (COUNT(CASE WHEN estado = 'presente' THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0)), 
        2
      ), 
      0
    )
    FROM public.asistencias 
    WHERE profesor_id = teacher_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Función para obtener cursos de un profesor
CREATE OR REPLACE FUNCTION public.get_teacher_courses(teacher_id uuid)
RETURNS TABLE (
  curso_id uuid,
  curso_nombre text,
  curso_codigo text,
  estudiantes_count bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    c.id as curso_id,
    c.nombre as curso_nombre,
    c.codigo as curso_codigo,
    COUNT(DISTINCT m.id_estudiante) as estudiantes_count
  FROM public.cursos c
  INNER JOIN public.matriculas m ON c.id = m.id_curso
  WHERE m.estado = 'activo'
  GROUP BY c.id, c.nombre, c.codigo
  ORDER BY c.nombre;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Políticas RLS para asistencias con el nuevo campo estado
DROP POLICY IF EXISTS "Profesores pueden ver asistencias de sus cursos" ON public.asistencias;
CREATE POLICY "Profesores pueden ver asistencias de sus cursos" 
ON public.asistencias 
FOR SELECT 
USING ((profesor_id = auth.uid()) OR (get_user_role(auth.uid()) = 'gestion_academica'::user_role));

DROP POLICY IF EXISTS "Profesores pueden actualizar sus asistencias" ON public.asistencias;
CREATE POLICY "Profesores pueden actualizar sus asistencias" 
ON public.asistencias 
FOR UPDATE 
USING ((profesor_id = auth.uid()) OR (get_user_role(auth.uid()) = 'gestion_academica'::user_role));

DROP POLICY IF EXISTS "Profesores pueden crear asistencias" ON public.asistencias;
CREATE POLICY "Profesores pueden crear asistencias" 
ON public.asistencias 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);