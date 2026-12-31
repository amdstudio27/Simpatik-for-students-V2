import { useEffect, useState } from 'react';
import { ArrowRight, Bell, BookOpen, CalendarDays, ChartNoAxesCombined, FileText, GraduationCap, Megaphone } from 'lucide-react';
import type { UIEvent } from 'react';
import { fetchStudentAnnouncements } from '../lib/supabase';
import type { Student, StudentAnnouncement } from '../lib/supabase';
import type { View } from '../App';

const info = [
  { label: 'Persentase Kehadiran', detail: 'Belum Ada Catatan Presensi', icon: ChartNoAxesCombined },
  { label: 'Islamic Life Skill', detail: 'Materi Keterampilan Hidup Islami', icon: GraduationCap },
  { label: 'Jurnal', detail: 'Belum Ada Catatan Jurnal', icon: BookOpen },
  { label: 'Pembayaran', detail: 'Data Belum Tersedia', icon: CalendarDays },
];

const formatDate = (value: Date) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(value);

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

  const now = new Date();

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const track = event.currentTarget;
    const max = track.scrollWidth - track.clientWidth;
    if (max > 0) setInfoIndex(Math.round((track.scrollLeft / max) * (info.length - 1)));
  };

  return (
    <div className="home-page">
      <section className="hh-head">
        <div className="hh-top">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.25, textTransform: 'none' }}>Simpatik for Students</div>
            <div style={{ marginTop: 2, fontSize: 11, color: '#d5e2ff', textTransform: 'none' }}>SMP Islam Al-Wasi’</div>
          </div>
          <button type="button" className="hh-bell" aria-label="Pengumuman" onClick={() => go('pengumuman')}><Bell size={22} /></button>
          <div className="hh-date">{formatDate(now)}</div>
        </div>
        <div className="hh-greeting" style={{ marginTop: 20 }}>Assalamualaikum,</div>
        <div className="hh-name">{student.name}</div>
        <div className="hh-meta">{student.className} • NISN {student.nisn || '—'}</div>
        <div className="hh-welcome">
          <div className="hh-welcome-copy">
            <div>Selamat Datang ✨</div>
            <div className="hh-title">Simpatik for Students</div>
            <div>Sistem Informasi Akademik Dan Asesmen SMP ISLAM AL-WASI’</div>
          </div>
          <img src={`${import.meta.env.BASE_URL}Desain%20tanpa%20judul_20261205_144752_0000.png`} alt="" />
        </div>
        <div className="hh-foot">Simpatik • SMP ISLAM AL-WASI’</div>
      </section>

      <section className="hh-actions" aria-label="Akses cepat">
        <button type="button" className="hh-primary" onClick={() => go('ujian')}><FileText size={19} />Kerjakan Ujian<ArrowRight size={18} /></button>
        <button type="button" onClick={() => go('ils')}><BookOpen size={19} />Materi (ILS)</button>
      </section>

      <section className="hh-card" aria-label="Pengumuman sekolah">
        <span className="hh-icon"><Megaphone size={23} /></span>
        <div className="hh-body">
          <b>Pengumuman</b>
          {announcementLoading ? <small>Memuat Pengumuman…</small> : announcementError ? <small role="status">{announcementError}</small> : announcements.length ? <>
            {announcements.map(item => <button key={item.id} type="button" className="hh-item" onClick={() => go('pengumuman')}><span>{item.judul}<small>{formatDate(new Date(item.diterbitkan_pada))}</small></span><ArrowRight size={16} /></button>)}
          </> : <small>Belum Ada Pengumuman Dari Sekolah.</small>}
        </div>
      </section>

      <section aria-label="Informasi Akademik">
        <h3 className="hh-heading">Informasi Akademik</h3>
        <div className="hh-track" onScroll={handleScroll}>
          {info.map(({ label, detail, icon: Icon }) => (
            <article className="hh-card" key={label}>
              <span className="hh-icon"><Icon size={23} /></span>
              <div className="hh-body"><b>{label}</b><small>{detail}</small></div>
              <span aria-label="Belum Ada Nilai">—</span>
            </article>
          ))}
        </div>
        <p className="hh-pages">{infoIndex + 1} / {info.length} • Geser Untuk Melihat Lainnya</p>
      </section>
    </div>
  );
}
