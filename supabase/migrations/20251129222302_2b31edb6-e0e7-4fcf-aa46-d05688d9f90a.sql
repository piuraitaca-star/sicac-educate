-- Fix: Insert missing estudiantes record for byhyteb2021@gmail.com
INSERT INTO public.estudiantes (user_id, nombre, apellido, email, estado)
SELECT 
  u.user_id,
  u.nombre,
  u.apellido,
  u.email,
  'activo'::student_status
FROM public.usuarios u
WHERE u.email = 'byhyteb2021@gmail.com'
  AND u.rol = 'estudiante'
  AND NOT EXISTS (
    SELECT 1 FROM public.estudiantes e WHERE e.user_id = u.user_id
  );