-- Crear enum para roles de usuario
CREATE TYPE public.user_role AS ENUM ('gestion_academica', 'profesor');

-- Crear enum para estados de estudiante
CREATE TYPE public.student_status AS ENUM ('aprobado', 'desaprobado', 'retirado', 'graduado');

-- Crear enum para condiciones de notas
CREATE TYPE public.grade_condition AS ENUM ('aprobado', 'desaprobado', 'retirado');

-- Tabla de usuarios con roles
CREATE TABLE public.usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    nombre TEXT NOT NULL,
    apellido TEXT NOT NULL,
    rol user_role NOT NULL DEFAULT 'profesor',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(user_id)
);

-- Tabla de estudiantes
CREATE TABLE public.estudiantes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    apellido TEXT NOT NULL,
    email TEXT,
    telefono TEXT,
    dni TEXT UNIQUE,
    fecha_nacimiento DATE,
    direccion TEXT,
    estado student_status DEFAULT 'aprobado',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabla de cursos
CREATE TABLE public.cursos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    creditos INTEGER DEFAULT 3,
    descripcion TEXT,
    ciclo INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabla de matrículas
CREATE TABLE public.matriculas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_estudiante UUID REFERENCES public.estudiantes(id) ON DELETE CASCADE,
    id_curso UUID REFERENCES public.cursos(id) ON DELETE CASCADE,
    fecha_matricula DATE DEFAULT CURRENT_DATE,
    estado TEXT DEFAULT 'activo',
    ciclo_academico TEXT NOT NULL,
    año INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(id_estudiante, id_curso, ciclo_academico, año)
);

-- Tabla de historial de notas
CREATE TABLE public.historial_notas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_estudiante UUID REFERENCES public.estudiantes(id) ON DELETE CASCADE,
    id_curso UUID REFERENCES public.cursos(id) ON DELETE CASCADE,
    nombre_estudiante TEXT NOT NULL,
    apellidos_estudiante TEXT NOT NULL,
    año INTEGER NOT NULL,
    ciclo TEXT NOT NULL,
    temporada TEXT NOT NULL,
    curso_nombre TEXT NOT NULL,
    nota DECIMAL(4,2) CHECK (nota >= 0 AND nota <= 20),
    condicion grade_condition,
    estado student_status DEFAULT 'aprobado',
    profesor_id UUID REFERENCES public.usuarios(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Tabla de asistencias
CREATE TABLE public.asistencias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_estudiante UUID REFERENCES public.estudiantes(id) ON DELETE CASCADE,
    id_curso UUID REFERENCES public.cursos(id) ON DELETE CASCADE,
    fecha DATE NOT NULL,
    presente BOOLEAN NOT NULL DEFAULT false,
    profesor_id UUID REFERENCES public.usuarios(id),
    observaciones TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(id_estudiante, id_curso, fecha)
);

-- Habilitar RLS en todas las tablas
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estudiantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cursos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matriculas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historial_notas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asistencias ENABLE ROW LEVEL SECURITY;

-- Función para obtener el rol del usuario actual
CREATE OR REPLACE FUNCTION public.get_user_role(user_uuid UUID)
RETURNS user_role
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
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

-- Función para actualizar timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- Triggers para actualizar timestamps
CREATE TRIGGER update_usuarios_updated_at
    BEFORE UPDATE ON public.usuarios
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_estudiantes_updated_at
    BEFORE UPDATE ON public.estudiantes
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_cursos_updated_at
    BEFORE UPDATE ON public.cursos
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_historial_notas_updated_at
    BEFORE UPDATE ON public.historial_notas
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Función y trigger para crear perfil de usuario automáticamente
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.usuarios (user_id, email, nombre, apellido, rol)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'nombre', 'Usuario'),
        COALESCE(NEW.raw_user_meta_data->>'apellido', 'Nuevo'),
        COALESCE((NEW.raw_user_meta_data->>'rol')::user_role, 'profesor')
    );
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();