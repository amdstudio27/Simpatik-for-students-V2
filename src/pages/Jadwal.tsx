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

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: queryError } = await supabase
        .from('jadwal_pelajaran')
        .select('id,hari,jam_ke,mulai,selesai,jenis,keterangan,mapel(nama)')
        .order('hari', { ascending: true })
        .order('jam_ke', { ascending: true });
      if (queryError) throw queryError;
      setRows((data || []) as unknown as ScheduleRow[]);
    } catch (err) {
      setError(errMessage(err, 'Jadwal pelajaran belum dapat dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <section className="card profile-loading"><LoaderCircle className="spin" size={24} /><span>Memuat jadwal pelajaran…</span></section>;

  return (
    <div className="stack">
      <section className="academic-banner">
        <span className="academic-icon"><CalendarDays size={28} /></span>
        <div><h2>Jadwal Pelajaran</h2><p>Jadwal kegiatan belajar di kelasmu</p></div>
      </section>
      {error && <section className="card"><p className="msg err"><AlertCircle size={18} />{error}</p><button className="btn-outline block" onClick={() => void load()}><RefreshCw size={18} /> Coba lagi</button></section>}
      {!error && (rows.length ? (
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
                  <div><b>{subject || item.jenis || 'Kegiatan belajar'}</b><small>Jam ke-{item.jam_ke}{item.keterangan ? ` · ${item.keterangan}` : ''}</small></div>
                </article>;
              })}
            </div>;
          })}
        </section>
      ) : <section className="card schedule-empty">
        <CalendarDays size={30} />
        <b>Jadwal belum tersedia</b>
        <p>Jadwal pelajaran kelasmu akan ditampilkan di sini setelah sekolah menerbitkannya.</p>
      </section>)}
    </div>
  );
}
