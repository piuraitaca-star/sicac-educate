-- Drop and recreate policies as PERMISSIVE for usuarios table
DROP POLICY IF EXISTS "Los usuarios pueden ver su propio perfil" ON public.usuarios;
DROP POLICY IF EXISTS "Gestión académica puede ver todos los usuarios" ON public.usuarios;
DROP POLICY IF EXISTS "Los usuarios pueden actualizar su propio perfil" ON public.usuarios;
DROP POLICY IF EXISTS "Estudiantes pueden ver profesores de sus cursos" ON public.usuarios;

-- Recreate as PERMISSIVE (default) - user needs to match ANY of these to access
CREATE POLICY "Los usuarios pueden ver su propio perfil"
ON public.usuarios
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Gestión académica puede ver todos los usuarios"
ON public.usuarios
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'gestion_academica'::user_role));

CREATE POLICY "Los usuarios pueden actualizar su propio perfil"
ON public.usuarios
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Estudiantes pueden ver profesores de sus cursos"
ON public.usuarios
FOR SELECT
TO authenticated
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