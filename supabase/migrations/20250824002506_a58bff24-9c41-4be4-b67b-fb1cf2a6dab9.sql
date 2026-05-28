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