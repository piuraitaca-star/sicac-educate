-- Add columns from profiles to usuarios table
ALTER TABLE public.usuarios 
ADD COLUMN IF NOT EXISTS telefono text,
ADD COLUMN IF NOT EXISTS bio text,
ADD COLUMN IF NOT EXISTS avatar_url text;

-- Copy data from profiles to usuarios (if any exists)
UPDATE public.usuarios u
SET 
  telefono = p.telefono,
  bio = p.bio,
  avatar_url = p.avatar_url
FROM public.profiles p
WHERE u.user_id = p.user_id;

-- Drop the trigger that creates profiles (correct name)
DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Drop the function with CASCADE to remove dependent objects
DROP FUNCTION IF EXISTS public.handle_new_user_profile() CASCADE;

-- Drop the profiles table
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Los usuarios pueden actualizar su propio perfil" ON public.usuarios;
DROP POLICY IF EXISTS "Los usuarios pueden ver su propio perfil" ON public.usuarios;
DROP POLICY IF EXISTS "Solo gestión académica puede ver todos los usuarios" ON public.usuarios;

-- Recreate with proper permissions
CREATE POLICY "Los usuarios pueden ver su propio perfil" 
ON public.usuarios
FOR SELECT 
USING (auth.uid() = user_id OR get_user_role(auth.uid()) = 'gestion_academica'::user_role);

CREATE POLICY "Los usuarios pueden actualizar su propio perfil" 
ON public.usuarios
FOR UPDATE 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Gestión académica puede ver todos los usuarios" 
ON public.usuarios
FOR SELECT 
USING (get_user_role(auth.uid()) = 'gestion_academica'::user_role);