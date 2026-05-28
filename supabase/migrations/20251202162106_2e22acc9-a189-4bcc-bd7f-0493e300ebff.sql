-- Allow students to view basic professor information for courses they are enrolled in
CREATE POLICY "Estudiantes pueden ver profesores de sus cursos" 
ON public.usuarios 
FOR SELECT 
USING (
  -- Students can see professors who teach courses they are enrolled in
  get_user_role(auth.uid()) = 'estudiante' 
  AND rol = 'profesor'
  AND user_id IN (
    SELECT c.profesor_id 
    FROM cursos c 
    WHERE c.id IN (
      SELECT unnest(m.id_curso) 
      FROM matriculas m 
      JOIN estudiantes e ON m.id_estudiante = e.id 
      WHERE e.user_id = auth.uid() 
      AND m.estado = 'activo'
    )
  )
);