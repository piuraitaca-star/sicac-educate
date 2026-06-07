-- 1. First, let's fix the has_role function to be more robust and avoid any recursion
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

-- 2. Create a safer get_user_role_v2 function
CREATE OR REPLACE FUNCTION public.get_user_role_v2(user_uuid uuid)
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = user_uuid LIMIT 1;
$$;

-- 3. Insert the missing user carlisto2025@sica.edu (user_id from auth logs: 52bdeda9-3014-4c22-ac2c-9cbca64d3a15)
-- INSERT INTO public.usuarios (user_id, email, nombre, apellido, rol)
-- VALUES (
--     '52bdeda9-3014-4c22-ac2c-9cbca64d3a15',
--     'carlisto2025@sica.edu',
--     'Carlisto',
--     'Test',
--     'estudiante'
-- )
-- ON CONFLICT (user_id) DO UPDATE SET rol = 'estudiante';

-- 4. Insert into user_roles table
-- INSERT INTO public.user_roles (user_id, role)
-- VALUES ('52bdeda9-3014-4c22-ac2c-9cbca64d3a15', 'estudiante')
-- ON CONFLICT (user_id, role) DO NOTHING;

-- 5. Create a student record in estudiantes table linked to this user
-- INSERT INTO public.estudiantes (user_id, nombre, apellido, email, estado)
-- VALUES (
--     '52bdeda9-3014-4c22-ac2c-9cbca64d3a15',
--     'Carlisto',
--     'Test',
--     'carlisto2025@sica.edu',
--     'activo'
-- );

-- 6. Add RLS policy for estudiantes to allow students to see their own data
DROP POLICY IF EXISTS "Estudiantes ven su propia info" ON public.estudiantes;
CREATE POLICY "Estudiantes ven su propia info"
ON public.estudiantes
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid() 
  OR public.has_role(auth.uid(), 'gestion_academica'::user_role) 
  OR public.has_role(auth.uid(), 'profesor'::user_role)
);

-- 7. Fix the handle_new_user trigger to properly handle all roles including estudiante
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
    
    -- If the role is estudiante, also create an entry in estudiantes table
    IF user_role_value = 'estudiante' THEN
        INSERT INTO public.estudiantes (user_id, nombre, apellido, email, estado)
        VALUES (
            NEW.id,
            COALESCE(NEW.raw_user_meta_data->>'nombre', 'Usuario'),
            COALESCE(NEW.raw_user_meta_data->>'apellido', 'Nuevo'),
            NEW.email,
            'activo'
        );
    END IF;
    
    RETURN NEW;
END;
$$;