import { useEffect, useState } from 'react';
import { ArrowRight, Bell, BookOpen, CalendarDays, ChartNoAxesCombined, FileText, GraduationCap, Megaphone } from 'lucide-react';
import type { UIEvent } from 'react';
import { fetchStudentAnnouncements } from '../lib/supabase';
import type { Student, StudentAnnouncement } from '../lib/supabase';
import type { View } from '../App';
import './Home.css';

const info = [
  { label: 'Persentase Kehadiran', detail: 'Belum Ada Catatan Presensi', icon: ChartNoAxesCombined },
  { label: 'Islamic Life Skill', detail: 'Materi Keterampilan Hidup Islami', icon: GraduationCap },
  { label: 'Jurnal', detail: 'Belum Ada Catatan Jurnal', icon: BookOpen },
  { label: 'Pembayaran', detail: 'Data Belum Tersedia', icon: CalendarDays },
];

const formatDate = (value: Date) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(value);

function StudentHeroIllustration() {
  return (
    <svg className="hh-student-art" viewBox="0 0 280 250" role="img" aria-label="Ilustrasi siswa berseragam membawa buku">
      <defs>
        <linearGradient id="student-shirt" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#dceaff" /></linearGradient>
        <linearGradient id="student-book" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#25b58b" /><stop offset="1" stopColor="#08785f" /></linearGradient>
        <linearGradient id="student-skin" x1="0" y1="0" x2="0.8" y2="1"><stop stopColor="#ffd8b5" /><stop offset="1" stopColor="#f2a978" /></linearGradient>
      </defs>
      <circle cx="154" cy="116" r="104" fill="#ffffff" opacity=".09" />
      <path d="M33 213c8-35 34-57 66-61l35 23 37-24c34 4 59 27 68 62v37H33z" fill="#153b82" />
      <path d="M71 169c-18 8-28 24-32 48l-7 33h49l12-74zM206 169c19 8 30 24 34 48l7 33h-48l-12-74z" fill="#102f6c" />
      <path d="M95 151h78l30 99H67z" fill="url(#student-shirt)" />
      <path d="M117 151l18 25 18-25 14 99h-64z" fill="#f8fbff" />
      <path d="M128 173h15l9 76h-34z" fill="#174a9b" />
      <path d="M129 171l8 10 8-10-3 18h-10z" fill="#f5c84b" />
      <path d="M107 153l-14 18-14-5 14 83h24l-3-76zM163 153l14 18 14-5-14 83h-23l4-76z" fill="#d8e8ff" stroke="#b7cff5" strokeWidth="2" />
      <path d="M96 150c-17 4-27 15-34 32l-9 67h38l19-71zM174 150c17 4 27 15 34 32l9 67h-38l-19-71z" fill="#2458a9" />
      <path d="M118 85c-10-4-20 3-20 15 0 10 7 17 17 17M174 85c10-4 20 3 20 15 0 10-7 17-17 17" fill="url(#student-skin)" stroke="#d98c68" strokeWidth="2" />
      <path d="M102 70c0-34 19-54 44-54 30 0 47 22 47 55v37c0 31-19 54-47 54s-45-23-45-54z" fill="url(#student-skin)" />
      <path d="M98 83c-7-42 13-73 49-73 34 0 55 27 48 75-8-7-14-18-17-29-19 8-43 11-66 8-2 8-7 15-14 19z" fill="#17223b" />
      <path d="M104 51c13-31 54-44 79-18-19-5-33 1-43 10 18-5 32-3 44 5-25-5-49 2-80 17z" fill="#263a5f" />
      <path d="M119 91c7-6 16-6 22 0M154 91c7-6 16-6 22 0" fill="none" stroke="#3d2a29" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="131" cy="105" rx="4" ry="6" fill="#26364b" /><ellipse cx="164" cy="105" rx="4" ry="6" fill="#26364b" />
      <path d="M137 128c9 9 20 9 29-1" fill="none" stroke="#a64c45" strokeWidth="4" strokeLinecap="round" />
      <path d="M126 147l11 15 12-15" fill="#fff" />
      <path d="M105 159l-20 20 11 11 19-17M174 159l19 20-10 11-18-17" fill="none" stroke="#b8d2fa" strokeWidth="5" />
      <path d="M83 182c-12 12-19 28-22 47" fill="none" stroke="#f2b38c" strokeWidth="15" strokeLinecap="round" />
      <path d="M60 221c-5-7-7-17-4-26 3-8 8-10 13-5l7 9 1-15c1-8 10-9 13-2l3 13 5-10c4-7 13-4 13 4l-2 18c-2 15-12 25-27 26-10 1-17-3-22-12z" fill="url(#student-skin)" stroke="#df986f" strokeWidth="2" />
      <path d="M166 178l35 12 23 51-54 9-26-37z" fill="url(#student-book)" stroke="#075b4d" strokeWidth="3" />
      <path d="M174 187l27 9 17 38-42 7-20-32z" fill="#159879" />
      <path d="M179 198l25 7M177 205l28 8" stroke="#a9ead8" strokeWidth="2" opacity=".8" />
      <path d="M194 183l14-5 12 7-14 5z" fill="#f6d77a" />
      <path d="M218 52l5 11 11 5-11 5-5 11-5-11-11-5 11-5zM61 91l4 8 8 4-8 4-4 8-4-8-8-4 8-4z" fill="#ffd96c" />
      <path d="M225 112l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff" opacity=".8" />
    </svg>
  );
}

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
      <div className="hb-bar">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.25, textTransform: 'none' }}>Simpatik for Students</div>
          <div style={{ marginTop: 2, fontSize: 11, color: '#d5e2ff', textTransform: 'none' }}>SMP Islam Al-Wasi’</div>
        </div>
        <button type="button" className="hh-bell" aria-label="Pengumuman" onClick={() => go('pengumuman')}><Bell size={22} /></button>
        <div className="hh-date">{formatDate(now)}</div>
      </div>

      <section className="hb-hero">
        <div className="hb-hero-copy">
          <div className="hh-greeting">Assalamualaikum,</div>
          <div className="hh-name">{student.name}</div>
          <div className="hh-meta"><span>{student.className}</span><i aria-hidden="true">•</i><span>NISN {student.nisn || '—'}</span></div>
        </div>
        <StudentHeroIllustration />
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
