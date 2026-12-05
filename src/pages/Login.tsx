import { useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, KeyRound, LoaderCircle } from 'lucide-react';
import { errMessage, loginWithNisn } from '../lib/supabase';
import type { Student } from '../lib/supabase';
import { Logo } from '../components/Logo';

export default function Login({ onLogin }: { onLogin: (s: Student) => void }) {
  const [nisn, setNisn] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    const clean = nisn.replace(/\D/g, '');
    if (!/^[0-9]{3,30}$/.test(clean)) { setError('Masukkan NISN Yang Benar.'); return; }
    setBusy(true); setError('');
    try { onLogin(await loginWithNisn(clean)); }
    catch (err) { setError(errMessage(err, 'Login Belum Berhasil. Periksa NISN.')); }
    finally { setBusy(false); }
  }

  return (
    <main className="login-screen">
      <section className="login-card">
        <Logo size={120} />
        <p className="eyebrow">SMP ISLAM AL-WASI’</p>
        <h1>SIMPATIK <span>For Students</span></h1>
        <p className="muted">Portal Siswa. Masuk Dengan NISN Yang Terdaftar.</p>
        <form onSubmit={submit} className="login-form">
          <label>NISN
            <input value={nisn} onChange={e => setNisn(e.target.value.replace(/\D/g, '').slice(0, 30))}
              inputMode="numeric" placeholder="Masukkan NISN" required autoComplete="off" />
          </label>
          {error && <p className="msg err"><AlertCircle size={16} />{error}</p>}
          <button className="btn-primary block" disabled={busy || nisn.length < 3}>
            {busy ? <LoaderCircle className="spin" size={20} /> : <KeyRound size={20} />} {busy ? 'Memverifikasi…' : 'Masuk'}
          </button>
        </form>
        <p className="login-foot">Qurani, Ramah Anak Dan Berkarakter</p>
      </section>
    </main>
  );
}
