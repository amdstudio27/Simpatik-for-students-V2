import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung.' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!url || !serviceKey || !jwt) return json({ error: 'Sesi siswa tidak tersedia.' }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await admin.auth.getUser(jwt);
  const user = authData.user;
  const studentId = Number(user?.app_metadata?.siswa_id);
  if (authError || !user || user.app_metadata?.peran !== 'siswa' || !Number.isSafeInteger(studentId) || studentId <= 0) {
    return json({ error: 'Akses hanya untuk akun siswa yang terverifikasi.' }, 403);
  }

  let body: { action?: unknown } | null;
  try { body = await req.json(); } catch { return json({ error: 'Permintaan tidak valid.' }, 400); }
  if (!body || body.action !== 'get') return json({ error: 'Aksi informasi akademik tidak dikenal.' }, 400);

  const { data: student, error: studentError } = await admin.from('siswa')
    .select('id,status')
    .eq('id', studentId)
    .maybeSingle();
  if (studentError || !student || student.status !== 'disetujui') {
    return json({ error: 'Data siswa tidak ditemukan atau belum disetujui.' }, 404);
  }

  const [attendanceResult, gradeResult, yearResult, settingsResult] = await Promise.all([
    admin.from('absensi')
      .select('id,tanggal,status,tahun_ajaran,semester,mapel:mapel(nama)')
      .eq('siswa_id', studentId)
      .order('tanggal', { ascending: false })
      .limit(100),
    admin.from('nilai')
      .select('id,nama_ujian,skor,created_at,mapel:mapel(nama)')
      .eq('siswa_id', studentId)
      .order('created_at', { ascending: false })
      .limit(100),
    admin.from('tahun_ajaran').select('nama').eq('aktif', true).maybeSingle(),
    admin.from('pengaturan_sekolah').select('semester_aktif').limit(1).maybeSingle(),
  ]);
  if (attendanceResult.error || gradeResult.error || yearResult.error || settingsResult.error) {
    console.error('Pembacaan informasi akademik siswa gagal:', {
      attendance: attendanceResult.error?.message,
      grades: gradeResult.error?.message,
      year: yearResult.error?.message,
      settings: settingsResult.error?.message,
    });
    return json({ error: 'Informasi akademik belum dapat dimuat. Silakan coba kembali.' }, 500);
  }

  return json({
    attendance: attendanceResult.data || [],
    grades: gradeResult.data || [],
    schoolYear: yearResult.data?.nama ?? null,
    semester: settingsResult.data?.semester_aktif ?? null,
  });
});
