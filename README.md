# SIMPATIK for Students V2

Portal siswa SMP Islam Al-Wasi' (Vite + React + TypeScript) yang memakai project Supabase SIMPATIK yang sama.

## Fase 1
- Login NISN lewat Edge Function `student-login` (sesi Supabase Auth)
- Home, Profil/Biodata (`student-profile`), Pengaduan rahasia (`student-complaint`), Akun
- Menu Ujian sementara membuka aplikasi Students versi sebelumnya

## Fase berikutnya
- Ujian semester (`student-exam`) dan ujian Google Form (`google-form-student`)
- Kehadiran, jurnal, Islamic Life Skill, pembayaran (menunggu data)

## Development
- Node.js 22
- `npm install`
- `npm run dev`
- `npm run build`

## Keamanan
- Hanya memakai kunci publik (publishable) Supabase; tidak ada service-role key di kode.
- Identitas siswa selalu diambil dari JWT di Edge Function, bukan dari input browser.
- Catatan: login saat ini hanya NISN. Faktor kedua (tanggal lahir atau PIN) direkomendasikan sebelum dipakai luas.
