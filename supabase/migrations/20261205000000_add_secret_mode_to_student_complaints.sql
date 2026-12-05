alter table public.pengaduan
  add column if not exists rahasia boolean not null default false;

create or replace view public.pengaduan_admin
with (security_invoker = true)
as
select
  id,
  case when rahasia then null else siswa_id end as siswa_id,
  case when rahasia then null else pengirim_user_id end as pengirim_user_id,
  kategori,
  judul,
  deskripsi,
  tanggal_kejadian,
  lokasi,
  status,
  catatan_admin,
  ditangani_oleh,
  created_at,
  updated_at,
  rahasia
from public.pengaduan;

grant select on public.pengaduan_admin to authenticated;
