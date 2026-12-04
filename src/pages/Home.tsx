import { ArrowRight, ChartNoAxesCombined, ClipboardCheck, MessageSquareWarning, NotebookPen, Sparkles, Wallet, CalendarCheck2, BookOpenCheck } from 'lucide-react';
import type { Student } from '../lib/supabase';
import type { View } from '../App';

const info = [
  { label: 'Islamic Life Skill', icon: Sparkles },
  { label: 'Jurnal', icon: NotebookPen },
  { label: 'Pembayaran', icon: Wallet },
];

export default function Home({ student, go }: { student: Student; go: (v: View) => void }) {
  return (
    <div className="stack">
      <section className="greet">
        <p>Assalamu’alaikum</p>
        <h2>{student.name}</h2>
        <span>Kelas {student.className}</span>
      </section>
      <section className="hero">
        <p>Welcome!</p>
        <h2>SIMPATIK FOR STUDENTS</h2>
        <span>Sistem Informasi Akademik dan Asesmen<br />SMP Islam Al-Wasi’</span>
      </section>
      <button className="action" onClick={() => go('presensi')}>
        <CalendarCheck2 size={28} /><span><b>Presensi Kehadiran</b><small>Lihat riwayat kehadiranmu</small></span><ArrowRight size={24} />
      </button>
      <button className="action" onClick={() => go('akademik')}>
        <BookOpenCheck size={28} /><span><b>Informasi Akademik</b><small>Lihat nilai dan hasil belajarmu</small></span><ArrowRight size={24} />
      </button>
      <button className="action" onClick={() => go('ujian')}>
        <ClipboardCheck size={28} /><span><b>Lihat dan kerjakan Ujian</b></span><ArrowRight size={24} />
      </button>
      <button className="action" onClick={() => go('pengaduan')}>
        <MessageSquareWarning size={28} /><span><b>Pengaduan</b><small>Sampaikan laporan secara rahasia</small></span><ArrowRight size={24} />
      </button>
      <section aria-label="Informasiku">
        <h3 className="section-title">Informasiku</h3>
        <div className="info-grid">
          <article><span className="info-ico"><ChartNoAxesCombined size={20} /></span><h4>Persentase Kehadiran</h4><strong>—</strong><small>Buka menu Presensi</small></article>
          {info.map(({ label, icon: Icon }) => (
            <article key={label}><span className="info-ico"><Icon size={20} /></span><h4>{label}</h4><strong>—</strong><small>Data belum tersedia</small></article>
          ))}
        </div>
      </section>
    </div>
  );
}
