-- ============================================================================
-- CODETHICS (UNIMAR) — MIGRACIÓN 03: UNICIDAD ESTRICTA DE CORREO Y CÉDULA
-- ============================================================================

CREATE UNIQUE INDEX IF NOT EXISTS compaprende_usuarios_correo_lower_uk
  ON public.compaprende_usuarios (lower(btrim(correo)));

CREATE UNIQUE INDEX IF NOT EXISTS compaprende_usuarios_cedula_digitos_uk
  ON public.compaprende_usuarios ((regexp_replace(cedula, '[^0-9]', '', 'g')))
  WHERE regexp_replace(cedula, '[^0-9]', '', 'g') <> '';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'compaprende_usuarios_cedula_key'
  ) THEN
    ALTER TABLE public.compaprende_usuarios
      ADD CONSTRAINT compaprende_usuarios_cedula_key UNIQUE (cedula);
  END IF;
END $$;
