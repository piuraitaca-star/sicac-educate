-- Primero, eliminamos las políticas existentes de la tabla estudiantes
DROP POLICY IF EXISTS "Gestión académica puede gestionar estudiantes" ON public.estudiantes;
DROP POLICY IF EXISTS "Profesores pueden ver estudiantes" ON public.estudiantes;

-- Aseguramos que RLS esté habilitado
ALTER TABLE public.estudiantes ENABLE ROW LEVEL SECURITY;

-- Forzamos RLS incluso para el propietario de la tabla (mayor seguridad)
ALTER TABLE public.estudiantes FORCE ROW LEVEL SECURITY;

-- Creamos políticas PERMISSIVE que requieren autenticación obligatoria
-- Política SELECT: Solo usuarios autenticados con rol 'gestion_academica' o 'profesor' pueden ver estudiantes
CREATE POLICY "Usuarios autenticados con rol pueden ver estudiantes"
ON public.estudiantes
FOR SELECT
TO authenticated
USING (
  get_user_role(auth.uid()) IN ('gestion_academica'::user_role, 'profesor'::user_role)
);

-- Política INSERT: Solo gestión académica puede crear estudiantes
CREATE POLICY "Gestión académica puede crear estudiantes"
ON public.estudiantes
FOR INSERT
TO authenticated
WITH CHECK (
  get_user_role(auth.uid()) = 'gestion_academica'::user_role
);

-- Política UPDATE: Solo gestión académica puede actualizar estudiantes
CREATE POLICY "Gestión académica puede actualizar estudiantes"
ON public.estudiantes
FOR UPDATE
TO authenticated
USING (
  get_user_role(auth.uid()) = 'gestion_academica'::user_role
)
WITH CHECK (
  get_user_role(auth.uid()) = 'gestion_academica'::user_role
);

-- Política DELETE: Solo gestión académica puede eliminar estudiantes
CREATE POLICY "Gestión académica puede eliminar estudiantes"
ON public.estudiantes
FOR DELETE
TO authenticated
USING (
  get_user_role(auth.uid()) = 'gestion_academica'::user_role
);