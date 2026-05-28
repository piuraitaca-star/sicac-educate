-- Create table for detailed evaluations
CREATE TABLE public.evaluaciones_detalle (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  historial_nota_id UUID REFERENCES public.historial_notas(id) ON DELETE CASCADE NOT NULL,
  nombre_campo TEXT NOT NULL,
  descripcion TEXT,
  peso NUMERIC NOT NULL CHECK (peso >= 0 AND peso <= 1),
  nota NUMERIC CHECK (nota >= 0 AND nota <= 20),
  es_parcial BOOLEAN DEFAULT false,
  orden INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.evaluaciones_detalle ENABLE ROW LEVEL SECURITY;

-- Policy: Students can view their own evaluations
CREATE POLICY "Estudiantes pueden ver sus evaluaciones"
ON public.evaluaciones_detalle
FOR SELECT
USING (
  historial_nota_id IN (
    SELECT hn.id FROM public.historial_notas hn
    JOIN public.estudiantes e ON hn.id_estudiante = e.id
    WHERE e.user_id = auth.uid()
  )
);

-- Policy: Professors can view evaluations for their courses
CREATE POLICY "Profesores pueden ver evaluaciones de sus cursos"
ON public.evaluaciones_detalle
FOR SELECT
USING (
  historial_nota_id IN (
    SELECT id FROM public.historial_notas WHERE profesor_id = auth.uid()
  )
  OR has_role(auth.uid(), 'gestion_academica'::user_role)
);

-- Policy: Professors can create evaluations
CREATE POLICY "Profesores pueden crear evaluaciones"
ON public.evaluaciones_detalle
FOR INSERT
WITH CHECK (
  historial_nota_id IN (
    SELECT id FROM public.historial_notas WHERE profesor_id = auth.uid()
  )
  OR has_role(auth.uid(), 'gestion_academica'::user_role)
);

-- Policy: Professors can update their evaluations
CREATE POLICY "Profesores pueden actualizar evaluaciones"
ON public.evaluaciones_detalle
FOR UPDATE
USING (
  historial_nota_id IN (
    SELECT id FROM public.historial_notas WHERE profesor_id = auth.uid()
  )
  OR has_role(auth.uid(), 'gestion_academica'::user_role)
);

-- Policy: Professors can delete their evaluations
CREATE POLICY "Profesores pueden eliminar evaluaciones"
ON public.evaluaciones_detalle
FOR DELETE
USING (
  historial_nota_id IN (
    SELECT id FROM public.historial_notas WHERE profesor_id = auth.uid()
  )
  OR has_role(auth.uid(), 'gestion_academica'::user_role)
);

-- Policy: Academic management can view all
CREATE POLICY "Gestión académica puede ver todas las evaluaciones"
ON public.evaluaciones_detalle
FOR SELECT
USING (has_role(auth.uid(), 'gestion_academica'::user_role));

-- Create index for better performance
CREATE INDEX idx_evaluaciones_detalle_historial ON public.evaluaciones_detalle(historial_nota_id);

-- Create trigger for updated_at
CREATE TRIGGER update_evaluaciones_detalle_updated_at
BEFORE UPDATE ON public.evaluaciones_detalle
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();