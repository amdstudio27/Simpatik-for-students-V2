import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Bell, CalendarDays, Camera, House, LoaderCircle, LogOut, MessageSquareText, MoreVertical, Moon, Sun, UserRound } from 'lucide-react';
import type { ChangeEvent } from 'react';
import type { LucideIcon } from 'lucide-react';
import { logout, restoreSession } from './lib/supabase';
import type { Student } from './lib/supabase';
import Login from './pages/Login';
import Home from './pages/Home';
import Pengumuman from './pages/Pengumuman';
import Ujian from './pages/Ujian';
import Profil from './pages/Profil';
import Pengaduan from './pages/Pengaduan';
import Akun from './pages/Akun';
import Presensi from './pages/Presensi';
import Akademik from './pages/Akademik';
import Jadwal from './pages/Jadwal';
import ILS from './pages/ILS';
import './topbar-menu.css';

export type View = 'home' | 'ujian' | 'jadwal' | 'profil' | 'akun' | 'pengaduan' | 'presensi' | 'akademik' | 'pengumuman' | 'ils';
const titles: Record<View, string> = { home: 'Home', ujian: 'Ujian', jadwal: 'Jadwal', profil: 'Profil', akun: 'Akun', pengaduan: 'Pengaduan', presensi: 'Presensi', akademik: 'Informasi Akademik', pengumuman: 'Pengumuman', ils: 'Islamic Life Skills' };
const nav: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'jadwal', label: 'Jadwal', icon: CalendarDays },
  { id: 'pengaduan', label: 'Pengaduan', icon: MessageSquareText },
  { id: 'profil', label: 'Profil', icon: UserRound },
];
const viewStorageKey = 'simpatik-students-v2-active-view';
const subtitleStorageKey = 'simpatik-students-v2-active-subtitle';
const validViews = Object.keys(titles) as View[];

function getSavedView(): View {
  try {
    const saved = sessionStorage.getItem(viewStorageKey);
    return saved && validViews.includes(saved as View) ? saved as View : 'home';
  } catch {
    return 'home';
  }
}

const avatarStorageKey = (studentId: string) => `simpatik-students-v2-avatar-${studentId}`;

async function compressAvatar(file: File): Promise<string> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const element = new Image();
    element.onload = () => { URL.revokeObjectURL(objectUrl); resolve(element); };
    element.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Foto Tidak Dapat Dibaca.')); };
    element.src = objectUrl;
  });

  const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Foto Belum Dapat Diproses.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(result => result ? resolve(result) : reject(new Error('Foto Belum Dapat Dikompres.')), 'image/jpeg', 0.82);
  });
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Foto Belum Dapat Disimpan.'));
    reader.onerror = () => reject(new Error('Foto Belum Dapat Disimpan.'));
    reader.readAsDataURL(blob);
  });
}

/* Nama selalu satu baris: huruf diperkecil sampai muat. */
function FitName({ name }: { name: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    let active = true;
    const fit = () => {
      if (!active) return;
      element.style.fontSize = '';
      let size = parseFloat(getComputedStyle(element).fontSize);
      while (size > 11 && element.scrollWidth > element.clientWidth) {
        size -= 0.5;
        element.style.fontSize = `${size}px`;
      }
    };
    fit();
    void document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => {
      active = false;
      window.removeEventListener('resize', fit);
    };
  }, [name]);

  return <h1 ref={ref} title={name}>{name}</h1>;
}

export default function App() {
  const [student, setStudent] = useState<Student | null>(null);
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState<View>(getSavedView);
  const [ilsBackHandler, setIlsBackHandler] = useState<(() => void) | null>(null);
  const handleIlsBackHandlerChange = useCallback((handler: (() => void) | null) => {
    setIlsBackHandler(() => handler);
  }, []);
  const [subTitle, setSubTitle] = useState(() => {
    try { return sessionStorage.getItem(subtitleStorageKey) || ''; }
    catch { return ''; }
  });
  const [avatar, setAvatar] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try { return localStorage.getItem('simpatik-students-v2-theme') === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  });
  const avatarInput = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    restoreSession().then(s => { if (alive) { setStudent(s); setChecking(false); } });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(viewStorageKey, view);
      sessionStorage.setItem(subtitleStorageKey, subTitle);
    } catch {
      // Halaman tetap dapat digunakan meskipun penyimpanan sesi browser tidak tersedia.
    }
  }, [view, subTitle]);

  useEffect(() => {
    try { localStorage.setItem('simpatik-students-v2-theme', theme); } catch { /* Tema tetap berlaku selama aplikasi terbuka. */ }
  }, [theme]);

  useEffect(() => {
    if (!student) { setAvatar(''); return; }
    try { setAvatar(localStorage.getItem(avatarStorageKey(student.id)) || ''); }
    catch { setAvatar(''); }
    setPhotoError('');
  }, [student?.id]);

  // Tutup menu titik tiga saat menyentuh area di luar menu atau menekan Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const go = (v: View) => { setMenuOpen(false); setView(v); setSubTitle(''); window.scrollTo({ top: 0 }); };
  const exit = async () => {
    setMenuOpen(false);
    await logout();
    setStudent(null);
    setAvatar('');
    setView('home');
    setSubTitle('');
    try {
      sessionStorage.removeItem(viewStorageKey);
      sessionStorage.removeItem(subtitleStorageKey);
    } catch {
      // Abaikan jika penyimpanan sesi browser tidak tersedia.
    }
  };

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Pilih Berkas Foto JPG, PNG, Atau WebP.');
      return;
    }
    try {
      const dataUrl = await compressAvatar(file);
      if (!student) return;
      localStorage.setItem(avatarStorageKey(student.id), dataUrl);
      setAvatar(dataUrl);
      setPhotoError('');
    } catch {
      setPhotoError('Foto Gagal Disimpan. Coba Gunakan Foto Lain.');
    }
  };

  if (checking) return <div className="center"><LoaderCircle className="spin" /> Memulihkan Sesi Siswa…</div>;
  if (!student) return <Login onLogin={s => { setStudent(s); setView('home'); setSubTitle(''); }} />;

  let body;
  if (view === 'home') body = <Home student={student} go={go} />;
  else if (view === 'ujian') body = <Ujian student={student} onTitleChange={setSubTitle} />;
  else if (view === 'jadwal') body = <Jadwal />;
  else if (view === 'profil') body = <Profil />;
  else if (view === 'pengaduan') body = <Pengaduan />;
  else if (view === 'presensi') body = <Presensi />;
  else if (view === 'akademik') body = <Akademik student={student} />;
  else if (view === 'pengumuman') body = <Pengumuman />;
  else if (view === 'ils') body = <ILS onTitleChange={setSubTitle} onBackHandlerChange={handleIlsBackHandlerChange} />;
  else if (view === 'akun') body = <Akun student={student} onLogout={() => void exit()} />;
  else body = (
    <section className="card center-card">
      <h2>{titles[view]}</h2>
      <p className="muted">Halaman Ini Sedang Dibangun Pada Langkah Berikutnya.</p>
      <button className="btn-outline" onClick={() => go('home')}>Kembali Ke Home</button>
    </section>
  );

  const renderMenu = (buttonClassName: string, iconSize: number) => (
    <div className="topbar-menu-wrap" ref={menuRef}>
      <button
        className={buttonClassName}
        type="button"
        aria-label="Menu"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(open => !open)}
      >
        <MoreVertical size={iconSize} />
      </button>
      {menuOpen && (
        <div className="topbar-dropdown" role="menu">
          <button type="button" role="menuitem" onClick={() => { setTheme(current => current === 'light' ? 'dark' : 'light'); setMenuOpen(false); }}>{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}{theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}</button>
          <button type="button" role="menuitem" onClick={() => go('akun')}><UserRound size={18} />Akun</button>
          <button type="button" role="menuitem" className="danger" onClick={() => void exit()}><LogOut size={18} />Keluar</button>
        </div>
      )}
    </div>
  );

  return (
    <div className="shell" data-theme={theme}>
      <header className="topwrap student-topbar">
        <div className="topcard">
          {view !== 'home' && <button className="round-btn soft" onClick={() => view === 'ils' && ilsBackHandler ? ilsBackHandler() : go('home')} aria-label="Kembali"><ArrowLeft size={21} /></button>}
          {view === 'home' ? (
            <>
              <div className="home-topbar-main">
                <button className="student-avatar" type="button" onClick={() => avatarInput.current?.click()} aria-label={`Ganti Foto Profil ${student.name}`}>
                  {avatar ? <img src={avatar} alt="" /> : <UserRound size={25} />}
                  <span className="student-avatar-camera"><Camera size={12} /></span>
                </button>
                <div className="topbar-identity">
                  <FitName name={student.name} />
                  <span>{student.className}</span>
                  {photoError && <small className="topbar-photo-error">{photoError}</small>}
                </div>
                <div className="home-topbar-actions">
                  <button className="home-topbar-icon-button" type="button" aria-label="Pengumuman" onClick={() => go("pengumuman")}><Bell size={21} /></button>
                  {renderMenu('home-topbar-icon-button', 22)}
                </div>
              </div>
              <input ref={avatarInput} className="student-avatar-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void handleAvatarChange(event)} aria-label="Pilih Foto Profil" />
              <div className="home-topbar-meta">
                <span className="home-topbar-nisn"><small>NISN</small><b>{student.nisn || '—'}</b></span>
                <span className="home-topbar-date">{new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</span>
              </div>
            </>
          ) : (
            <>
              <input ref={avatarInput} className="student-avatar-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void handleAvatarChange(event)} aria-label="Pilih Foto Profil" />
              <div className="topbar-identity"><h1>{subTitle || titles[view]}</h1></div>
              {renderMenu('topbar-menu-button', 22)}
            </>
          )}
        </div>
      </header>
      <main className="page">{body}</main>
      <nav className="bottomnav" aria-label="Menu Utama Siswa">
        {nav.map(({ id, label, icon: Icon }) => (
          <button key={id} className={view === id ? 'on' : ''} onClick={() => go(id)} aria-current={view === id ? 'page' : undefined}><Icon size={26} /><span>{label}</span></button>
        ))}
      </nav>
    </div>
  );
}
