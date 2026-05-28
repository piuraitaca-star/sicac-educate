-- Primero eliminar la foreign key existente si existe
ALTER TABLE public.cursos 
DROP CONSTRAINT IF EXISTS cursos_profesor_fkey;

-- Agregar la foreign key correcta que apunta a la tabla usuarios
ALTER TABLE public.cursos
ADD CONSTRAINT cursos_profesor_id_fkey 
FOREIGN KEY (profesor_id) 
REFERENCES public.usuarios(user_id) 
ON DELETE SET NULL;