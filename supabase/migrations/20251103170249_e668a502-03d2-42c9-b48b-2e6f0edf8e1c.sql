-- Fix get_teacher_courses function to handle id_curso as uuid array
CREATE OR REPLACE FUNCTION public.get_teacher_courses(teacher_id uuid)
RETURNS TABLE(curso_id uuid, curso_nombre text, curso_codigo text, estudiantes_count bigint)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    c.id as curso_id,
    c.nombre as curso_nombre,
    c.codigo as curso_codigo,
    COUNT(DISTINCT m.id_estudiante) as estudiantes_count
  FROM public.cursos c
  LEFT JOIN public.matriculas m ON c.id = ANY(m.id_curso) AND m.estado = 'activo'
  WHERE c.profesor_id = teacher_id
  GROUP BY c.id, c.nombre, c.codigo
  ORDER BY c.nombre;
END;
$function$;