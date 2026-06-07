-- Fix RLS policies for ciclos_academicos to use has_role() function
-- which correctly queries the user_roles table (source of truth)

DROP POLICY IF EXISTS "Gestión académica puede crear ciclos" ON ciclos_academicos;
DROP POLICY IF EXISTS "Gestión académica puede eliminar ciclos" ON ciclos_academicos;
DROP POLICY IF EXISTS "Gestión académica puede actualizar ciclos" ON ciclos_academicos;

CREATE POLICY "Gestión académica puede crear ciclos" ON ciclos_academicos
  FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'gestion_academica'::user_role));

CREATE POLICY "Gestión académica puede eliminar ciclos" ON ciclos_academicos
  FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'gestion_academica'::user_role));

CREATE POLICY "Gestión académica puede actualizar ciclos" ON ciclos_academicos
  FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'gestion_academica'::user_role));