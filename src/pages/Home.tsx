import { ArrowRight, ChartNoAxesCombined, ClipboardCheck, MessageSquareWarning, NotebookPen, Sparkles, Wallet } from 'lucide-react';
import type { Student } from '../lib/supabase';
import type { View } from '../App';

const info = [
  { label: 'Persentase Kehadiran', icon: ChartNoAxesCombined },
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
      <button className="action" onClick={() => go('ujian')}>
        <ClipboardCheck size={28} /><span><b>Lihat dan kerjakan Ujian</b></span><ArrowRight size={24} />
      </button>
      <button className="action" onClick={() => go('pengaduan')}>
        <MessageSquareWarning size={28} /><span><b>Pengaduan</b><small>Sampaikan laporan secara rahasia</small></span><ArrowRight size={24} />
      </button>
      <section aria-label="Informasiku">
        <h3 className="section-title">Informasiku</h3>
        <div className="info-grid">
          {info.map(({ label, icon: Icon }) => (
            <article key={label}><span className="info-ico"><Icon size={20} /></span><h4>{label}</h4><strong>—</strong><small>Data belum tersedia</small></article>
          ))}
        </div>
      </section>
    </div>
  );
}
