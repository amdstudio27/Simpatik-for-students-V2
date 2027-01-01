// Biodata hanya disimpan di memori selama aplikasi terbuka, tidak ditulis ke perangkat.
import { callFn, supabase } from './supabase';

let cache: { owner: string; student: unknown } | null = null;
let pending: { owner: string; request: Promise<unknown> } | null = null;

const currentOwner = () => localStorage.getItem('simpatik-students-v2-identity') || '';

export function getCachedProfile<T>(): T | null {
  return cache && cache.owner === currentOwner() ? cache.student as T : null;
}

export function setCachedProfile(student: unknown) {
  cache = { owner: currentOwner(), student };
}

export function fetchProfile<T>(): Promise<T> {
  const owner = currentOwner();
  if (pending && pending.owner === owner) return pending.request as Promise<T>;
  const request = callFn<{ student: T }>('student-profile', { action: 'get' })
    .then(result => {
      if (currentOwner() === owner) cache = { owner, student: result.student };
      return result.student;
    })
    .finally(() => { if (pending?.request === request) pending = null; });
  pending = { owner, request };
  return request;
}

// Ambil biodata lebih awal begitu sesi siswa aktif.
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') { cache = null; pending = null; return; }
  if (session?.user.app_metadata?.peran !== 'siswa') return;
  setTimeout(() => {
    if (currentOwner() && !getCachedProfile()) void fetchProfile().catch(() => undefined);
  }, 500);
});
