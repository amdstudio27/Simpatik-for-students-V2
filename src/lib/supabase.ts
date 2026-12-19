import { createClient, FunctionsHttpError } from '@supabase/supabase-js';

const URL = 'https://kionzmyjgcjxbzuxacfp.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_PwXclKB1-hZ6i03NEjBRmQ_JhCPSEbt';
const IDENTITY_KEY = 'simpatik-students-v2-identity';

export const publicSupabase = createClient(URL, PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });

export const supabase = createClient(URL, PUBLISHABLE_KEY, {
  auth: { storageKey: 'simpatik-students-v2-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

export type Student = { id: string; name: string; className: string; nis: string; nisn: string; gender: string };

export function errMessage(e: unknown, fallback = 'Terjadi kesalahan. Coba lagi.') {
  return (e as { message?: string } | null)?.message || fallback;
}

export async function callFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let message = error.message;
    if (error instanceof FunctionsHttpError) {
      try {
        const payload = await error.context.json();
        message = payload?.error || payload?.message || message;
      } catch { /* pakai pesan bawaan */ }
    }
    throw new Error(message);
  }
  return data as T;
}

function isStudentSession(meta: Record<string, unknown> | undefined, id: string) {
  return meta?.peran === 'siswa' && String(meta?.siswa_id) === String(id);
}

export async function loginWithNisn(nisn: string): Promise<Student> {
  const res = await callFn<{ token_hash?: string; student?: Record<string, unknown> }>('student-login', { nisn });
  if (!res.token_hash || !res.student) throw new Error('NISN tidak sesuai atau akun belum disetujui.');
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: res.token_hash, type: 'magiclink' });
  if (error || !data.session) throw new Error(errMessage(error, 'Sesi siswa gagal dibuat.'));
  const s = res.student;
  if (!isStudentSession(data.session.user.app_metadata, String(s.id))) {
    await supabase.auth.signOut();
    throw new Error('Sesi siswa tidak dapat diverifikasi.');
  }
  const student: Student = {
    id: String(s.id), name: String(s.name), className: String(s.className),
    nis: String(s.nis ?? ''), nisn: String(s.nisn ?? nisn), gender: String(s.gender ?? ''),
  };
  localStorage.setItem(IDENTITY_KEY, JSON.stringify(student));
  return student;
}

export async function restoreSession(): Promise<Student | null> {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY);
    const { data } = await supabase.auth.getSession();
    if (!raw || !data.session) return null;
    const student = JSON.parse(raw) as Student;
    const check = await supabase.auth.getUser();
    if (check.error || !check.data.user || !isStudentSession(check.data.user.app_metadata, student.id)) throw new Error('invalid');
    return student;
  } catch {
    await logout();
    return null;
  }
}

export async function logout() {
  try { await supabase.auth.signOut(); } catch { /* sesi lokal tetap dihapus */ }
  localStorage.removeItem(IDENTITY_KEY);
}

export type StudentAnnouncement = { id: string; judul: string; isi: string; kategori: string; diterbitkan_pada: string; kedaluwarsa_pada: string | null; };

export async function fetchStudentAnnouncements(limit?: number): Promise<StudentAnnouncement[]> {
  const now = new Date().toISOString();
  let query = publicSupabase.from('pengumuman').select('id, judul, isi, kategori, diterbitkan_pada, kedaluwarsa_pada').eq('status', 'terbit').not('diterbitkan_pada', 'is', null).lte('diterbitkan_pada', now).or('kedaluwarsa_pada.is.null,kedaluwarsa_pada.gt.' + now).order('diterbitkan_pada', { ascending: false });
  if (typeof limit === 'number') query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw new Error(error.message || 'Pengumuman belum dapat dimuat.');
  return (data || []) as StudentAnnouncement[];
}

export type IlsCategory = 'dzikir' | 'taharah' | 'bacaan_salat' | 'doa';

export type IlsMaterial = {
  id: string;
  kategori: IlsCategory;
  judul: string;
  ringkasan: string;
  isi_arab: string;
  isi_latin: string;
  terjemahan: string;
  penjelasan: string;
  audio_path: string | null;
  video_path: string | null;
  video_url: string | null;
  urutan: number;
};

export async function fetchIlsMaterials(): Promise<IlsMaterial[]> {
  const { data, error } = await supabase
    .from('ils_materi')
    .select('id, kategori, judul, ringkasan, isi_arab, isi_latin, terjemahan, penjelasan, audio_path, video_path, video_url, urutan')
    .eq('status', 'terbit')
    .order('urutan', { ascending: true });
  if (error) throw new Error(error.message || 'Materi ILS belum dapat dimuat.');
  return (data || []) as IlsMaterial[];
}

export async function createIlsMediaUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('ils-media').createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) throw new Error(error?.message || 'Media belum dapat dibuka.');
  return data.signedUrl;
}
