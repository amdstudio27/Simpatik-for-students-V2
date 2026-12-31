import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CalendarDays, Clock3, LoaderCircle, RefreshCw } from 'lucide-react';
import { supabase, errMessage } from '../lib/supabase';

type ScheduleRow = {
  id: number;
  hari: number;
  jam_ke: number;
  mulai: string | null;
  selesai: string | null;
  jenis: string | null;
  keterangan: string | null;
  mapel: { nama?: string } | Array<{ nama?: string }> | null;
};

const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const clock = (value?: string | null) => value ? value.slice(0, 5) : '—';

export default function Jadwal() {
  const [rows, setRows] = useState<ScheduleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [academicYear, setAcademicYear] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data: year, error: yearError } = await supabase
        .from('tahun_ajaran')
        .select('id,nama')
        .eq('aktif', true)
        .maybeSingle();
      if (yearError) throw yearError;
      if (!year) throw new Error('Tahun Ajaran Aktif Belum Ditentukan.');
      setAcademicYear(year.nama);
      const { data, error: queryError } = await supabase
        .from('jadwal_pelajaran')
        .select('id,hari,jam_ke,mulai,selesai,jenis,keterangan,mapel(nama)')
        .eq('tahun_ajaran_id', year.id)
        .eq('semester', 'Genap')
        .order('hari', { ascending: true })
        .order('jam_ke', { ascending: true });
      if (queryError) throw queryError;
      setRows((data || []) as unknown as ScheduleRow[]);
    } catch (err) {
      setError(errMessage(err, 'Jadwal Pelajaran Belum Dapat Dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="stack">
      <section className="schedule-intro">
        <div className="schedule-intro-visual">
          <img className="schedule-intro-image" src="/Desain%20tanpa%20judul_20261231_233404_0000.svg" alt="" />
          <h2 className="schedule-intro-title">Jadwal Pelajaran</h2>
        </div>
        <div className="schedule-intro-copy">
          <b>Semester Genap · {academicYear || 'Tahun Ajaran Aktif'}</b>
          <p>Atur persiapan belajar dengan melihat mata pelajaran, urutan jam, dan waktu setiap kegiatan sekolah. Jadwal ini menjadi panduan kegiatan belajar dari hari Senin hingga Jumat.</p>
        </div>
      </section>
      {loading && <section className="card profile-loading"><LoaderCircle className="spin" size={24} /><span>Memuat Jadwal Pelajaran…</span></section>}
      {!loading && error && <section className="card"><p className="msg err"><AlertCircle size={18} />{error}</p><button className="btn-outline block" onClick={() => void load()}><RefreshCw size={18} /> Coba Lagi</button></section>}
      {!loading && !error && (rows.length ? (
        <section className="card schedule-page-list">
          {days.map((day, index) => {
            const items = rows.filter(row => row.hari === index + 1);
            if (!items.length) return null;
            return <div className="schedule-day" key={day}>
              <h3>{day}</h3>
              {items.map(item => {
                const subject = Array.isArray(item.mapel) ? item.mapel[0]?.nama : item.mapel?.nama;
                return <article className="schedule-row" key={item.id}>
                  <span className="schedule-time"><Clock3 size={15} />{clock(item.mulai)}–{clock(item.selesai)}</span>
                  <div><b>{subject || item.jenis || 'Kegiatan Belajar'}</b><small>Jam Ke-{item.jam_ke}{item.keterangan ? ` · ${item.keterangan}` : ''}</small></div>
                </article>;
              })}
            </div>;
          })}
        </section>
      ) : <section className="card schedule-empty">
        <CalendarDays size={30} />
        <b>Jadwal Belum Tersedia</b>
        <p>Jadwal Semester Genap Kelasmu Akan Ditampilkan Di Sini Setelah Sekolah Menerbitkannya.</p>
      </section>)}
    </div>
  );
}
