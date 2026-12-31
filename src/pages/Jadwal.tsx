import { CalendarDays, Clock3 } from 'lucide-react';

type DemoScheduleRow = {
  id: number;
  hari: number;
  jam_ke: number;
  mulai: string;
  selesai: string;
  mapel: string;
};

const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
const demoRows: DemoScheduleRow[] = [
  { id: 1, hari: 1, jam_ke: 1, mulai: '07:30', selesai: '08:10', mapel: 'Pendidikan Agama Islam' },
  { id: 2, hari: 1, jam_ke: 2, mulai: '08:10', selesai: '08:50', mapel: 'Matematika' },
  { id: 3, hari: 1, jam_ke: 3, mulai: '09:10', selesai: '09:50', mapel: 'Bahasa Indonesia' },
  { id: 4, hari: 2, jam_ke: 1, mulai: '07:30', selesai: '08:10', mapel: 'Bahasa Inggris' },
  { id: 5, hari: 2, jam_ke: 2, mulai: '08:10', selesai: '08:50', mapel: 'Ilmu Pengetahuan Alam' },
  { id: 6, hari: 2, jam_ke: 3, mulai: '09:10', selesai: '09:50', mapel: 'Pendidikan Pancasila' },
  { id: 7, hari: 3, jam_ke: 1, mulai: '07:30', selesai: '08:10', mapel: 'Matematika' },
  { id: 8, hari: 3, jam_ke: 2, mulai: '08:10', selesai: '08:50', mapel: 'Tahfiz Al-Qur’an' },
  { id: 9, hari: 3, jam_ke: 3, mulai: '09:10', selesai: '09:50', mapel: 'Ilmu Pengetahuan Sosial' },
  { id: 10, hari: 4, jam_ke: 1, mulai: '07:30', selesai: '08:10', mapel: 'Bahasa Indonesia' },
  { id: 11, hari: 4, jam_ke: 2, mulai: '08:10', selesai: '08:50', mapel: 'Pendidikan Jasmani' },
  { id: 12, hari: 4, jam_ke: 3, mulai: '09:10', selesai: '09:50', mapel: 'Bahasa Inggris' },
  { id: 13, hari: 5, jam_ke: 1, mulai: '07:30', selesai: '08:10', mapel: 'Pendidikan Agama Islam' },
  { id: 14, hari: 5, jam_ke: 2, mulai: '08:10', selesai: '08:50', mapel: 'Seni Budaya' },
  { id: 15, hari: 5, jam_ke: 3, mulai: '09:10', selesai: '09:50', mapel: 'Prakarya' },
];
export default function Jadwal() {
  return (
    <div className="stack">
      <section className="schedule-intro">
        <div className="schedule-intro-visual">
          <img className="schedule-intro-image" src="/Desain%20tanpa%20judul_20261231_233404_0000.svg" alt="" />
          <div className="schedule-intro-overlay">
            <h2 className="schedule-intro-title">Lihat Jadwal Belajarmu</h2>
            <p className="schedule-intro-subtitle">Semangat belajar dan raih<br />cita-citamu</p>
          </div>
        </div>
      </section>
      <div className="schedule-demo-note">MODE DEMO · Jadwal contoh, bukan jadwal resmi sekolah</div>
      <section className="card schedule-page-list">
        {days.map((day, index) => {
          const items = demoRows.filter(row => row.hari === index + 1);
          return <div className="schedule-day" key={day}>
            <h3>{day}</h3>
            {items.map(item => (
              <article className="schedule-row" key={item.id}>
                <span className="schedule-time"><Clock3 size={15} />{item.mulai}–{item.selesai}</span>
                <div><b>{item.mapel}</b><small>Jam Ke-{item.jam_ke}</small></div>
              </article>
            ))}
          </div>;
        })}
      </section>
    </div>
  );
}
