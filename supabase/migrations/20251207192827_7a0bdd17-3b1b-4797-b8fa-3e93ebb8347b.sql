-- Fix RLS policies for cursos table to use has_role() function
-- which correctly queries the user_roles table (source of truth)

-- Drop existing policies that use get_user_role()
DROP POLICY IF EXISTS "Profesores pueden crear sus cursos" ON cursos;
DROP POLICY IF EXISTS "Profesores pueden actualizar sus cursos" ON cursos;
DROP POLICY IF EXISTS "Profesores pueden ver cursos" ON cursos;
DROP POLICY IF EXISTS "Solo gestión académica puede eliminar cursos" ON cursos;
DROP POLICY IF EXISTS "Gestión académica puede gestionar cursos" ON cursos;

-- Recreate policies using has_role() function

-- Gestión académica can do everything
CREATE POLICY "Gestión académica puede gestionar cursos" ON cursos
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'gestion_academica'::user_role))
  WITH CHECK (has_role(auth.uid(), 'gestion_academica'::user_role));

-- Profesores can view courses
CREATE POLICY "Profesores pueden ver cursos" ON cursos
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'gestion_academica'::user_role) OR has_role(auth.uid(), 'profesor'::user_role));

-- Profesores can create courses (assigned to themselves) or gestion_academica can create any
CREATE POLICY "Profesores pueden crear sus cursos" ON cursos
  FOR INSERT TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'gestion_academica'::user_role) OR 
    (has_role(auth.uid(), 'profesor'::user_role) AND profesor_id = auth.uid())
  );

-- Profesores can update their own courses, gestion_academica can update any
CREATE POLICY "Profesores pueden actualizar sus cursos" ON cursos
  FOR UPDATE TO authenticated
  USING (
    has_role(auth.uid(), 'gestion_academica'::user_role) OR 
    (has_role(auth.uid(), 'profesor'::user_role) AND profesor_id = auth.uid())
  );

-- Only gestion_academica can delete courses
CREATE POLICY "Solo gestión académica puede eliminar cursos" ON cursos
  FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'gestion_academica'::user_role));