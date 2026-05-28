-- Insert matricula for existing student bryan53qm@gmail.com
INSERT INTO matriculas (id_estudiante, año, ciclo_academico, estado, fecha_matricula, id_curso)
SELECT 
  e.id,
  2025,
  'I',
  'activo',
  CURRENT_DATE,
  ARRAY[]::uuid[]
FROM estudiantes e
WHERE e.email = 'bryan53qm@gmail.com'
AND NOT EXISTS (
  SELECT 1 FROM matriculas m 
  WHERE m.id_estudiante = e.id 
  AND m.año = 2025 
  AND m.ciclo_academico = 'I'
);