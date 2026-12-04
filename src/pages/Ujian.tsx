import { ExternalLink, ClipboardCheck } from 'lucide-react';

const OLD_APP = 'https://amdstudio27.github.io/Simpatik-For-Students/?student=1';

export default function Ujian() {
  return (
    <section className="card center-card">
      <span className="avatar-lg"><ClipboardCheck size={34} /></span>
      <h2>Ujian</h2>
      <p className="muted">Modul ujian sedang dipindahkan ke versi baru. Untuk sementara, kerjakan ujian melalui aplikasi SIMPATIK for Students versi sebelumnya (masuk ulang dengan NISN).</p>
      <a className="btn-primary" href={OLD_APP} target="_blank" rel="noopener noreferrer"><ExternalLink size={20} /> Buka Ujian</a>
    </section>
  );
}
