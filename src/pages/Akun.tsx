import { LogOut, ShieldCheck } from 'lucide-react';
import type { Student } from '../lib/supabase';
import { Logo } from '../components/Logo';

export default function Akun({ student, onLogout }: { student: Student; onLogout: () => void }) {
  const rows: [string, string][] = [['Nama', student.name], ['Kelas', student.className], ['NIS', student.nis || '—'], ['NISN', student.nisn || '—']];
  return (
    <div className="stack">
      <section className="card center-card">
        <Logo size={84} />
        <h2>{student.name}</h2>
        <p className="muted">Kelas {student.className}</p>
      </section>
      <section className="card">
        <dl className="rows">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>
      <section className="card">
        <div className="sec-head"><ShieldCheck size={22} /><div><b>Keamanan Akun</b><p className="muted">Sesi Tersimpan Di Perangkat Ini. Keluar Dulu Jika Memakai Perangkat Bersama.</p></div></div>
        <button className="btn-outline block" onClick={onLogout}><LogOut size={20} /> Keluar Dari Akun Siswa</button>
      </section>
    </div>
  );
}
