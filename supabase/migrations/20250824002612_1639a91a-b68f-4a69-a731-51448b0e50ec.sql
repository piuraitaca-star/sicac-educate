-- Función para obtener el rol del usuario actual
CREATE OR REPLACE FUNCTION public.get_user_role(user_uuid UUID)
RETURNS user_role
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT rol FROM public.usuarios WHERE user_id = user_uuid;
$$;

-- Políticas RLS para usuarios
CREATE POLICY "Los usuarios pueden ver su propio perfil"
ON public.usuarios
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Solo gestión académica puede ver todos los usuarios"
ON public.usuarios
FOR SELECT
USING (public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Los usuarios pueden actualizar su propio perfil"
ON public.usuarios
FOR UPDATE
USING (auth.uid() = user_id);

-- Políticas RLS para estudiantes
CREATE POLICY "Gestión académica puede gestionar estudiantes"
ON public.estudiantes
FOR ALL
USING (public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Profesores pueden ver estudiantes"
ON public.estudiantes
FOR SELECT
USING (public.get_user_role(auth.uid()) IN ('gestion_academica', 'profesor'));

-- Políticas RLS para cursos
CREATE POLICY "Todos los usuarios autenticados pueden ver cursos"
ON public.cursos
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Solo gestión académica puede crear cursos"
ON public.cursos
FOR INSERT
WITH CHECK (public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Solo gestión académica puede actualizar cursos"
ON public.cursos
FOR UPDATE
USING (public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Solo gestión académica puede eliminar cursos"
ON public.cursos
FOR DELETE
USING (public.get_user_role(auth.uid()) = 'gestion_academica');

-- Políticas RLS para matrículas
CREATE POLICY "Gestión académica puede gestionar matrículas"
ON public.matriculas
FOR ALL
USING (public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Profesores pueden ver matrículas"
ON public.matriculas
FOR SELECT
USING (public.get_user_role(auth.uid()) IN ('gestion_academica', 'profesor'));

-- Políticas RLS para historial de notas
CREATE POLICY "Gestión académica puede ver todo el historial"
ON public.historial_notas
FOR SELECT
USING (public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Profesores pueden crear notas"
ON public.historial_notas
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Profesores pueden actualizar sus notas"
ON public.historial_notas
FOR UPDATE
USING (profesor_id = auth.uid() OR public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Solo gestión académica puede eliminar notas"
ON public.historial_notas
FOR DELETE
USING (public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Profesores pueden ver notas de sus cursos"
ON public.historial_notas
FOR SELECT
USING (profesor_id = auth.uid() OR public.get_user_role(auth.uid()) = 'gestion_academica');

-- Políticas RLS para asistencias
CREATE POLICY "Gestión académica puede ver todas las asistencias"
ON public.asistencias
FOR SELECT
USING (public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Profesores pueden crear asistencias"
ON public.asistencias
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Profesores pueden actualizar sus asistencias"
ON public.asistencias
FOR UPDATE
USING (profesor_id = auth.uid() OR public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Solo gestión académica puede eliminar asistencias"
ON public.asistencias
FOR DELETE
USING (public.get_user_role(auth.uid()) = 'gestion_academica');

CREATE POLICY "Profesores pueden ver asistencias de sus cursos"
ON public.asistencias
FOR SELECT
USING (profesor_id = auth.uid() OR public.get_user_role(auth.uid()) = 'gestion_academica');