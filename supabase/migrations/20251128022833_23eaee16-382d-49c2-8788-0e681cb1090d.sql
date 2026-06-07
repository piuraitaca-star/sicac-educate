-- 1. DROP the problematic RLS policies on user_roles that cause infinite recursion
DROP POLICY IF EXISTS "Only admins can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;

-- 2. Create proper RLS policies using the has_role() SECURITY DEFINER function
-- Users can view their own roles
CREATE POLICY "Users can view own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Admins can view all roles (using security definer function to avoid recursion)
CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'gestion_academica'::user_role));

-- Admins can insert roles (using security definer function)
CREATE POLICY "Admins can insert roles"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'gestion_academica'::user_role));

-- Admins can update roles (using security definer function)
CREATE POLICY "Admins can update roles"
ON public.user_roles
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'gestion_academica'::user_role));

-- Admins can delete roles (using security definer function)
CREATE POLICY "Admins can delete roles"
ON public.user_roles
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'gestion_academica'::user_role));

-- 3. Update the handle_new_user() function to also insert into user_roles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role_value user_role;
BEGIN
    -- Get the role from metadata or default to 'profesor'
    user_role_value := COALESCE((NEW.raw_user_meta_data->>'rol')::user_role, 'profesor');
    
    -- Insert into usuarios table
    INSERT INTO public.usuarios (user_id, email, nombre, apellido, rol)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'nombre', 'Usuario'),
        COALESCE(NEW.raw_user_meta_data->>'apellido', 'Nuevo'),
        user_role_value
    );
    
    -- Also insert into user_roles table (source of truth for roles)
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, user_role_value)
    ON CONFLICT (user_id, role) DO NOTHING;
    
    RETURN NEW;
END;
$$;

-- 4. Sync existing users from usuarios to user_roles (one-time migration)
INSERT INTO public.user_roles (user_id, role)
SELECT user_id, rol
FROM public.usuarios
WHERE user_id IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;