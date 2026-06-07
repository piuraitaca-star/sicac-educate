-- Add policy allowing students to see all courses (for curriculum/pending courses view)
CREATE POLICY "Estudiantes pueden ver todos los cursos para malla curricular"
ON public.cursos
FOR SELECT
USING (has_role(auth.uid(), 'estudiante'::user_role));