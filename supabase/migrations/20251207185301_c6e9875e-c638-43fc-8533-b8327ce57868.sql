-- Fix: Overly permissive INSERT policy on historial_notas
-- Current policy allows any authenticated user to insert grades
-- New policy restricts to professors (for their own courses) and gestion_academica

DROP POLICY IF EXISTS "Profesores pueden crear notas" ON historial_notas;

CREATE POLICY "Profesores pueden crear notas" ON historial_notas
  FOR INSERT TO authenticated
  WITH CHECK (
    (profesor_id = auth.uid() AND has_role(auth.uid(), 'profesor'::user_role))
    OR has_role(auth.uid(), 'gestion_academica'::user_role)
  );