import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, BookOpen, CalendarDays, ChartNoAxesCombined, ChevronLeft, ChevronRight,
  GraduationCap
} from 'lucide-react';
import type { TouchEvent } from 'react';
import { fetchStudentAnnouncements } from '../lib/supabase';
import type { Student, StudentAnnouncement } from '../lib/supabase';
import type { View } from '../App';

const info = [
  { label: 'Persentase Kehadiran', detail: 'Belum Ada Catatan Presensi', icon: ChartNoAxesCombined },
  { label: 'Islamic Life Skill', detail: 'Materi Keterampilan Hidup Islami', icon: GraduationCap },
  { label: 'Jurnal', detail: 'Belum Ada Catatan Jurnal', icon: BookOpen },
  { label: 'Pembayaran', detail: 'Data Belum Tersedia', icon: CalendarDays },
];

export default function Home({ student, go }: { student: Student; go: (v: View) => void }) {
  const [infoIndex, setInfoIndex] = useState(0);
  const [announcements, setAnnouncements] = useState<StudentAnnouncement[]>([]);
  const [announcementLoading, setAnnouncementLoading] = useState(true);
  const [announcementError, setAnnouncementError] = useState('');

  useEffect(() => {
    let active = true;
    fetchStudentAnnouncements(3).then(items => { if (active) setAnnouncements(items); })
      .catch(error => { if (active) setAnnouncementError(error instanceof Error ? error.message : 'Pengumuman belum dapat dimuat.'); })
      .finally(() => { if (active) setAnnouncementLoading(false); });
    return () => { active = false; };
  }, []);
  const touchStart = useRef<number | null>(null);
  const currentInfo = info[infoIndex];
  const InfoIcon = currentInfo.icon;

  const changeInfo = (direction: number) => {
    setInfoIndex(index => (index + direction + info.length) % info.length);
  };
  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    touchStart.current = event.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 35) changeInfo(distance < 0 ? 1 : -1);
    touchStart.current = null;
  };

  return (
    <div className="home-page">
      <section className="home-welcome">
        <div className="home-welcome-copy">
          <h2><span className="hero-greeting">Selamat Datang ✨</span><strong style={{ fontSize: 'clamp(25px, 7.6vw, 38px)' }}>Simpatik for Students</strong></h2>
          <span>Sistem Informasi Akademik Dan Asesmen <span style={{ display: 'block' }}>SMP ISLAM AL-WASI’</span></span>
        </div>
        <div className="home-school-logo-clip">
          <img
            className="home-school-logo"
            src={`${import.meta.env.BASE_URL}Desain%20tanpa%20judul_20261205_144752_0000.png`}
            alt="Ilustrasi siswa Simpatik for Students"
          />
        </div>
      </section>

      <section className="home-learning-section" aria-label="Akses cepat">
        <button className="home-learning-button" onClick={() => go('ujian')}>
          <span>Kerjakan Ujian</span><ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <button className="home-quiz-button" onClick={() => go('ils')}>
          ILS
        </button>
      </section>

      <section className="home-announcement" aria-label="Pengumuman sekolah">
        <div className="home-announcement-heading">
          <span className="home-announcement-icon"><BookOpen size={18} /></span>
          <h3>Pengumuman</h3>
        </div>
        {announcementLoading ? <p>Memuat Pengumuman…</p> : announcementError ? <p role="status">{announcementError}</p> : announcements.length ? <div className="home-announcement-list">{announcements.map(item => <button key={item.id} type="button" className="home-announcement-item" onClick={() => go('pengumuman')}><span><b>{item.judul}</b><small>{new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(item.diterbitkan_pada))}</small></span><ArrowRight size={17} /></button>)}<button type="button" className="home-announcement-more" onClick={() => go('pengumuman')}>Lihat Semua Pengumuman <ArrowRight size={15} /></button></div> : <p>Belum Ada Pengumuman Dari Sekolah.</p>}
      </section>

      <section
        className="home-info-panel"
        aria-label="Informasi Akademik"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="home-info-heading">
          <h3>Informasi Akademik</h3>
          <div className="home-info-controls">
            <button onClick={() => changeInfo(-1)} aria-label="Informasi Sebelumnya"><ChevronLeft size={17} /></button>
            <button onClick={() => changeInfo(1)} aria-label="Informasi Berikutnya"><ChevronRight size={17} /></button>
          </div>
        </div>
        <article className="home-info-card">
          <span className="home-info-icon"><InfoIcon size={19} /></span>
          <div><b>{currentInfo.label}</b><small>{currentInfo.detail}</small></div>
          <span className="home-info-status" aria-label="Belum Ada Nilai">—</span>
        </article>
        <p className="home-info-pagination">{infoIndex + 1} / {info.length} · Geser untuk melihat lainnya</p>
      </section>
    </div>
  );
}
