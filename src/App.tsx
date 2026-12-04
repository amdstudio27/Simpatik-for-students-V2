import { useEffect, useState } from 'react';
import { ArrowLeft, Bell, ClipboardCheck, GraduationCap, LoaderCircle, ShieldCheck, UserRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { logout, restoreSession } from './lib/supabase';
import type { Student } from './lib/supabase';
import Login from './pages/Login';
import Home from './pages/Home';
import Ujian from './pages/Ujian';
import Profil from './pages/Profil';
import Pengaduan from './pages/Pengaduan';
import Akun from './pages/Akun';
import Presensi from './pages/Presensi';
import Akademik from './pages/Akademik';

export type View = 'home' | 'ujian' | 'profil' | 'akun' | 'pengaduan' | 'presensi' | 'akademik';
const titles: Record<View, string> = { home: 'Home', ujian: 'Ujian', profil: 'Profil', akun: 'Akun', pengaduan: 'Pengaduan', presensi: 'Presensi', akademik: 'Informasi Akademik' };
const nav: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Home', icon: GraduationCap },
  { id: 'ujian', label: 'Ujian', icon: ClipboardCheck },
  { id: 'profil', label: 'Profil', icon: UserRound },
  { id: 'akun', label: 'Akun', icon: ShieldCheck },
];

export default function App() {
  const [student, setStudent] = useState<Student | null>(null);
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState<View>('home');

  useEffect(() => {
    let alive = true;
    restoreSession().then(s => { if (alive) { setStudent(s); setChecking(false); } });
    return () => { alive = false; };
  }, []);

  const go = (v: View) => { setView(v); window.scrollTo({ top: 0 }); };
  const exit = async () => { await logout(); setStudent(null); setView('home'); };

  if (checking) return <div className="center"><LoaderCircle className="spin" /> Memulihkan sesi siswa…</div>;
  if (!student) return <Login onLogin={s => { setStudent(s); setView('home'); }} />;

  let body;
  if (view === 'home') body = <Home student={student} go={go} />;
  else if (view === 'ujian') body = <Ujian student={student} />;
  else if (view === 'profil') body = <Profil />;
  else if (view === 'pengaduan') body = <Pengaduan />;
  else if (view === 'presensi') body = <Presensi />;
  else if (view === 'akademik') body = <Akademik student={student} />;
  else if (view === 'akun') body = <Akun student={student} onLogout={() => void exit()} />;
  else body = (
    <section className="card center-card">
      <h2>{titles[view]}</h2>
      <p className="muted">Halaman ini sedang dibangun pada langkah berikutnya.</p>
      <button className="btn-outline" onClick={() => go('home')}>Kembali ke Home</button>
    </section>
  );

  return (
    <div className="shell">
      <header className="topwrap"><div className="topcard">
        {view !== 'home' && <button className="round-btn soft" onClick={() => go('home')} aria-label="Kembali"><ArrowLeft size={22} /></button>}
        <div className="titles"><h1>{titles[view]}</h1><span>SIMPATIK FOR STUDENTS</span></div>
        <button className="round-btn bell" aria-label="Notifikasi"><Bell size={22} /></button>
      </div></header>
      <main className="page">{body}</main>
      <nav className="bottomnav" aria-label="Menu utama siswa">
        {nav.map(({ id, label, icon: Icon }) => (
          <button key={id} className={view === id ? 'on' : ''} onClick={() => go(id)} aria-current={view === id ? 'page' : undefined}><Icon size={26} /><span>{label}</span></button>
        ))}
      </nav>
    </div>
  );
}
