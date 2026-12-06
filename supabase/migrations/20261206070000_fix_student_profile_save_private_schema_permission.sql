-- Allow trusted server-side roles to pass the official student-data guard
-- without requiring access to the private schema.
CREATE OR REPLACE FUNCTION public.cegah_ubah_data_resmi()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;

  IF private.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.nama IS DISTINCT FROM OLD.nama
     OR NEW.nis IS DISTINCT FROM OLD.nis
     OR NEW.nisn IS DISTINCT FROM OLD.nisn
     OR NEW.kelas_id IS DISTINCT FROM OLD.kelas_id
     OR NEW.jenis_kelamin IS DISTINCT FROM OLD.jenis_kelamin
     OR NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Hanya admin yang boleh mengubah data resmi siswa';
  END IF;

  RETURN NEW;
END
$function$;
