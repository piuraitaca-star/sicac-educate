-- Fix RLS policies for usuarios table to use has_role() function
-- which correctly queries the user_roles table (source of truth)

-- Drop existing policies that use get_user_role()
DROP POLICY IF EXISTS "Los usuarios pueden ver su propio perfil" ON usuarios;
DROP POLICY IF EXISTS "Gestión académica puede ver todos los usuarios" ON usuarios;
DROP POLICY IF EXISTS "Los usuarios pueden actualizar su propio perfil" ON usuarios;
DROP POLICY IF EXISTS "Estudiantes pueden ver profesores de sus cursos" ON usuarios;

-- Recreate policies using has_role() function

-- Users can view their own profile
CREATE POLICY "Los usuarios pueden ver su propio perfil" ON usuarios
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Gestión académica can view all users
CREATE POLICY "Gestión académica puede ver todos los usuarios" ON usuarios
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'gestion_academica'::user_role));

-- Users can update their own profile
CREATE POLICY "Los usuarios pueden actualizar su propio perfil" ON usuarios
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Students can view professors of their courses
CREATE POLICY "Estudiantes pueden ver profesores de sus cursos" ON usuarios
  FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'estudiante'::user_role) 
    AND rol = 'profesor'::user_role 
    AND user_id IN (
      SELECT c.profesor_id
      FROM cursos c
      WHERE c.id IN (
        SELECT unnest(m.id_curso)
        FROM matriculas m
        JOIN estudiantes e ON m.id_estudiante = e.id
        WHERE e.user_id = auth.uid() AND m.estado = 'activo'
      )
    )
  );