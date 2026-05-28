-- =============================================
-- FASE 1: Agregar rol 'estudiante' al enum
-- =============================================
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'estudiante';

-- =============================================
-- FASE 2: Crear tabla user_roles (seguridad)
-- =============================================
CREATE TABLE IF NOT EXISTS public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role user_role NOT NULL,
    created_at timestamptz DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Habilitar RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Only admins can manage roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role = 'gestion_academica'
  )
);

-- =============================================
-- FASE 3: Función segura para verificar roles
-- =============================================
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role user_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Función para obtener rol del usuario (nueva versión)
CREATE OR REPLACE FUNCTION public.get_user_role_v2(user_uuid uuid)
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = user_uuid LIMIT 1;
$$;

-- =============================================
-- FASE 4: Migrar roles existentes desde usuarios
-- =============================================
INSERT INTO public.user_roles (user_id, role)
SELECT user_id, rol FROM public.usuarios 
WHERE user_id IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- =============================================
-- FASE 5: Agregar user_id a estudiantes
-- =============================================
ALTER TABLE public.estudiantes 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_estudiantes_user_id ON public.estudiantes(user_id);

-- =============================================
-- FASE 6: Políticas RLS para estudiantes
-- =============================================

-- Estudiantes pueden ver su propia información
CREATE POLICY "Estudiantes ven su propia info"
ON public.estudiantes
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid() OR 
  public.has_role(auth.uid(), 'gestion_academica') OR 
  public.has_role(auth.uid(), 'profesor')
);

-- Estudiantes ven sus propias notas
CREATE POLICY "Estudiantes ven sus notas"
ON public.historial_notas
FOR SELECT
TO authenticated
USING (
  id_estudiante IN (SELECT id FROM public.estudiantes WHERE user_id = auth.uid()) OR
  profesor_id = auth.uid() OR
  public.has_role(auth.uid(), 'gestion_academica')
);

-- Estudiantes ven sus matrículas
CREATE POLICY "Estudiantes ven sus matriculas"
ON public.matriculas
FOR SELECT
TO authenticated
USING (
  id_estudiante IN (SELECT id FROM public.estudiantes WHERE user_id = auth.uid()) OR
  public.has_role(auth.uid(), 'gestion_academica') OR
  public.has_role(auth.uid(), 'profesor')
);

-- Estudiantes ven su asistencia
CREATE POLICY "Estudiantes ven su asistencia"
ON public.asistencias
FOR SELECT
TO authenticated
USING (
  id_estudiante IN (SELECT id FROM public.estudiantes WHERE user_id = auth.uid()) OR
  profesor_id = auth.uid() OR
  public.has_role(auth.uid(), 'gestion_academica')
);