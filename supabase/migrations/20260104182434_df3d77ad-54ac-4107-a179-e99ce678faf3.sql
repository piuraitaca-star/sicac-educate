-- First, let's add ON DELETE CASCADE to the foreign keys that reference auth.users

-- Drop existing constraint on usuarios if it exists and recreate with CASCADE
ALTER TABLE public.usuarios
DROP CONSTRAINT IF EXISTS usuarios_user_id_fkey;

ALTER TABLE public.usuarios
ADD CONSTRAINT usuarios_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;

-- Drop existing constraint on estudiantes if it exists and recreate with CASCADE
ALTER TABLE public.estudiantes
DROP CONSTRAINT IF EXISTS estudiantes_user_id_fkey;

ALTER TABLE public.estudiantes
ADD CONSTRAINT estudiantes_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;

-- Drop existing constraint on user_roles if it exists and recreate with CASCADE
ALTER TABLE public.user_roles
DROP CONSTRAINT IF EXISTS user_roles_user_id_fkey;

ALTER TABLE public.user_roles
ADD CONSTRAINT user_roles_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;

-- For cursos, set profesor_id to NULL when teacher is deleted
ALTER TABLE public.cursos
DROP CONSTRAINT IF EXISTS cursos_profesor_id_fkey;

ALTER TABLE public.cursos
ADD CONSTRAINT cursos_profesor_id_fkey 
FOREIGN KEY (profesor_id) 
REFERENCES auth.users(id) 
ON DELETE SET NULL;

-- For historial_notas, set profesor_id to NULL when teacher is deleted
ALTER TABLE public.historial_notas
DROP CONSTRAINT IF EXISTS historial_notas_profesor_id_fkey;

ALTER TABLE public.historial_notas
ADD CONSTRAINT historial_notas_profesor_id_fkey 
FOREIGN KEY (profesor_id) 
REFERENCES auth.users(id) 
ON DELETE SET NULL;

-- For asistencias, set profesor_id to NULL when teacher is deleted
ALTER TABLE public.asistencias
DROP CONSTRAINT IF EXISTS asistencias_profesor_id_fkey;

ALTER TABLE public.asistencias
ADD CONSTRAINT asistencias_profesor_id_fkey 
FOREIGN KEY (profesor_id) 
REFERENCES auth.users(id) 
ON DELETE SET NULL;