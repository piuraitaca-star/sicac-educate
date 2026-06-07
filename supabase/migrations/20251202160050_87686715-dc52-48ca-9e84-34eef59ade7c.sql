-- Allow students to view courses they are enrolled in
CREATE POLICY "Estudiantes pueden ver cursos en los que están matriculados" 
ON public.cursos 
FOR SELECT 
USING (
  get_user_role(auth.uid()) = 'estudiante' 
  AND id IN (
    SELECT unnest(m.id_curso) 
    FROM matriculas m 
    JOIN estudiantes e ON m.id_estudiante = e.id 
    WHERE e.user_id = auth.uid() 
    AND m.estado = 'activo'
  )
);