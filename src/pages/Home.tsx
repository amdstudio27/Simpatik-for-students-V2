import { useRef, useState } from 'react';
import {
  Bell, BookOpen, CalendarDays, ChartNoAxesCombined, ChevronLeft, ChevronRight,
  ClipboardCheck, GraduationCap, MessageSquareText, Minus
} from 'lucide-react';
import type { TouchEvent } from 'react';
import type { Student } from '../lib/supabase';
import type { View } from '../App';

const info = [
  { label: 'Persentase Kehadiran', detail: 'Data belum tersedia', icon: ChartNoAxesCombined },
  { label: 'Islamic Life Skill', detail: 'Data belum tersedia', icon: GraduationCap },
  { label: 'Jurnal', detail: 'Data belum tersedia', icon: BookOpen },
  { label: 'Pembayaran', detail: 'Data belum tersedia', icon: CalendarDays },
];

const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
const sampleSchedule = [
  { subject: 'Matematika', time: '07.30–08.50' },
  { subject: 'Bahasa Indonesia', time: '09.10–10.30' },
  { subject: 'IPA', time: '10.40–12.00' },
];

export default function Home({ student, go }: { student: Student; go: (v: View) => void }) {
  const [infoIndex, setInfoIndex] = useState(0);
  const [selectedDay, setSelectedDay] = useState('Senin');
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
      <header className="home-brand">
        <div className="home-brand-mark"><GraduationCap size={21} strokeWidth={2.1} /></div>
        <div className="home-brand-copy"><b>SIMPATIK</b><span>SMP Islam Al-Wasi’</span></div>
        <span className="home-brand-spacer" />
        <div className="home-brand-bell" aria-label="Notifikasi"><Bell size={18} /></div>
      </header>

      <section className="home-welcome">
        <div className="home-welcome-copy">
          <p>Assalamu’alaikum, {student.name}</p>
          <h2>Selamat datang di <strong>SIMPATIK for Students</strong></h2>
          <span>Portal siswa SMP Islam Al-Wasi’</span>
        </div>
        <img
          className="home-school-logo"
          src="https://raw.githubusercontent.com/amdstudio27/Simpatik-SMP-Islam-Al-Wasi-/main/public/logo-alwasi.png"
          alt="Logo SMP Islam Al-Wasi’"
        />
      </section>

      <section className="home-quick-section" aria-label="Akses cepat">
        <h3 className="home-section-heading">Akses cepat</h3>
        <div className="home-quick-grid">
          <button className="home-quick-card" onClick={() => go('ujian')}>
            <span><ClipboardCheck size={20} /></span><b>Ujian</b>
          </button>
          <button className="home-quick-card" onClick={() => go('akademik')}>
            <span><BookOpen size={20} /></span><b>Ruang Belajar</b>
          </button>
          <button className="home-quick-card" onClick={() => go('pengaduan')}>
            <span><MessageSquareText size={20} /></span><b>Pengaduan</b>
          </button>
        </div>
      </section>

      <section
        className="home-info-panel"
        aria-label="Informasiku"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="home-info-heading">
          <h3>Informasiku</h3>
          <div className="home-info-controls">
            <button onClick={() => changeInfo(-1)} aria-label="Informasi sebelumnya"><ChevronLeft size={17} /></button>
            <button onClick={() => changeInfo(1)} aria-label="Informasi berikutnya"><ChevronRight size={17} /></button>
          </div>
        </div>
        <article className="home-info-card">
          <span className="home-info-icon"><InfoIcon size={19} /></span>
          <div><b>{currentInfo.label}</b><small>{currentInfo.detail}</small></div>
          <strong><Minus size={19} /></strong>
        </article>
        <p className="home-info-pagination">{infoIndex + 1} / {info.length} · Geser untuk melihat lainnya</p>
      </section>

      <section className="home-schedule card">
        <div className="home-schedule-heading">
          <h3>Jadwal pelajaran</h3>
          <p>Contoh jadwal Senin–Jumat</p>
        </div>
        <div className="home-day-tabs" role="group" aria-label="Pilih hari">
          {days.map(day => (
            <button key={day} className={selectedDay === day ? 'active' : ''} onClick={() => setSelectedDay(day)}>{day}</button>
          ))}
        </div>
        <div className="home-schedule-list">
          {sampleSchedule.map(item => (
            <div key={item.subject}><b>{item.subject}</b><span>{item.time}</span></div>
          ))}
        </div>
      </section>
    </div>
  );
}
