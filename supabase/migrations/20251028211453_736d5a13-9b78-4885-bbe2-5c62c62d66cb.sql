-- Habilitar RLS en la tabla cursos (si no está habilitado)
ALTER TABLE public.cursos ENABLE ROW LEVEL SECURITY;

-- Política para que gestión académica pueda gestionar todos los cursos
DROP POLICY IF EXISTS "Gestión académica puede gestionar cursos" ON public.cursos;
CREATE POLICY "Gestión académica puede gestionar cursos"
ON public.cursos
FOR ALL
USING (get_user_role(auth.uid()) = 'gestion_academica'::user_role);

-- Política para que profesores puedan ver todos los cursos
DROP POLICY IF EXISTS "Profesores pueden ver cursos" ON public.cursos;
CREATE POLICY "Profesores pueden ver cursos"
ON public.cursos
FOR SELECT
USING (get_user_role(auth.uid()) = ANY (ARRAY['gestion_academica'::user_role, 'profesor'::user_role]));

-- Política para que profesores puedan crear cursos asignados a ellos
DROP POLICY IF EXISTS "Profesores pueden crear sus cursos" ON public.cursos;
CREATE POLICY "Profesores pueden crear sus cursos"
ON public.cursos
FOR INSERT
WITH CHECK (
  profesor_id = auth.uid() OR 
  get_user_role(auth.uid()) = 'gestion_academica'::user_role
);

-- Política para que profesores puedan actualizar sus propios cursos
DROP POLICY IF EXISTS "Profesores pueden actualizar sus cursos" ON public.cursos;
CREATE POLICY "Profesores pueden actualizar sus cursos"
ON public.cursos
FOR UPDATE
USING (
  profesor_id = auth.uid() OR 
  get_user_role(auth.uid()) = 'gestion_academica'::user_role
);

-- Política para que solo gestión académica pueda eliminar cursos
DROP POLICY IF EXISTS "Solo gestión académica puede eliminar cursos" ON public.cursos;
CREATE POLICY "Solo gestión académica puede eliminar cursos"
ON public.cursos
FOR DELETE
USING (get_user_role(auth.uid()) = 'gestion_academica'::user_role);