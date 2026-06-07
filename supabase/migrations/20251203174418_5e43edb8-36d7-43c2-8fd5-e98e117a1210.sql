-- Create table for academic cycles management
CREATE TABLE public.ciclos_academicos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE,
  año INTEGER NOT NULL,
  numero_ciclo TEXT NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT true,
  fecha_inicio DATE,
  fecha_fin DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ciclos_academicos ENABLE ROW LEVEL SECURITY;

-- Policies: Everyone authenticated can read cycles
CREATE POLICY "Usuarios autenticados pueden ver ciclos"
ON public.ciclos_academicos
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Only gestion_academica can manage cycles
CREATE POLICY "Gestión académica puede crear ciclos"
ON public.ciclos_academicos
FOR INSERT
WITH CHECK (get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Gestión académica puede actualizar ciclos"
ON public.ciclos_academicos
FOR UPDATE
USING (get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Gestión académica puede eliminar ciclos"
ON public.ciclos_academicos
FOR DELETE
USING (get_user_role(auth.uid()) = 'gestion_academica');

-- Add trigger for updated_at
CREATE TRIGGER update_ciclos_academicos_updated_at
BEFORE UPDATE ON public.ciclos_academicos
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert existing cycles based on the enum
INSERT INTO public.ciclos_academicos (nombre, año, numero_ciclo, activo)
VALUES 
  ('2025-I', 2025, 'I', true),
  ('2025-II', 2025, 'II', true),
  ('2025-III', 2025, 'III', true),
  ('2025-IV', 2025, 'IV', true);