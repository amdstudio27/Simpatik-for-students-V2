import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarCheck2, CheckCircle2, Clock3, LoaderCircle, RefreshCw } from 'lucide-react';
import { errMessage } from '../lib/supabase';
import { getStudentAcademic, subjectName, type AttendanceRow } from '../lib/studentAcademic';

const statusLabels: Record<string, string> = {
  hadir: 'Hadir', izin: 'Izin', sakit: 'Sakit', alpa: 'Alpa',
  terlambat: 'Terlambat', tahfiz: 'Tahfiz',
};
const statusClass: Record<string, string> = {
  hadir: 'present', izin: 'permission', sakit: 'sick', alpa: 'absent',
  terlambat: 'late', tahfiz: 'tahfiz',
};
function dateLabel(value: string) {
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(date);
}

// Juli–Desember = Ganjil, Januari–Juni = Genap.
function periodOfDate(date: Date) {
  const year = date.getFullYear();
  const odd = date.getMonth() >= 6;
  return { year: odd ? `${year}/${year + 1}` : `${year - 1}/${year}`, semester: odd ? 'Ganjil' : 'Genap' };
}

// Label periode memakai data catatan; jika kosong, dihitung dari tanggalnya.
function periodKey(row: AttendanceRow) {
  const fallback = periodOfDate(new Date(row.tanggal + 'T00:00:00'));
  const raw = String(row.semester || '').toLowerCase();
  const semester = raw === '1' || raw.includes('ganjil') ? 'Ganjil' : raw === '2' || raw.includes('genap') ? 'Genap' : fallback.semester;
  const year = row.tahun_ajaran?.match(/\d{4}\/\d{4}/)?.[0] || fallback.year;
  return `${year} ${semester}`;
}
function periodLabel(key: string) {
  const [year, semester] = key.split(' ');
  return `Semester ${semester} ${year}`;
}

export default function Presensi() {
  const [allRows, setRows] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const today = periodOfDate(new Date());
  const currentPeriod = `${today.year} ${today.semester}`;
  const [period, setPeriod] = useState(currentPeriod);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await getStudentAcademic();
      setRows(data.attendance || []);
    } catch (e) {
      setError(errMessage(e, 'Riwayat Presensi Belum Dapat Dimuat. Silakan Coba Kembali.'));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const periods = useMemo(() => [...new Set([currentPeriod, ...allRows.map(periodKey)])].sort().reverse(), [allRows, currentPeriod]);
  const rows = useMemo(() => allRows.filter(row => periodKey(row) === period), [allRows, period]);
  const counts = useMemo(() => rows.reduce<Record<string, number>>((result, row) => {
    const key = row.status.toLowerCase();
    result[key] = (result[key] || 0) + 1;
    return result;
  }, {}), [rows]);
  const presentPercent = rows.length ? Math.round(((counts.hadir || 0) / rows.length) * 100) : 0;

  if (loading) return <section className="card academic-loading"><LoaderCircle className="spin" size={24} /> Menyiapkan Riwayat Presensi…</section>;

  return (
    <div className="stack">
      <section className="academic-banner">
        <span className="academic-icon"><CalendarCheck2 size={28} /></span>
        <div><h2>Riwayat Presensi</h2><p>{periodLabel(period)}{period === currentPeriod ? ' · Sedang Berjalan' : ' · Sudah Berakhir'}</p></div>
      </section>
      {!error && <label className="profile-field">
        <span>Pilih Semester</span>
        <select value={period} onChange={e => setPeriod(e.target.value)}>
          {periods.map(key => <option key={key} value={key}>{periodLabel(key)}</option>)}
        </select>
      </label>}
      {error && <section className="card"><p className="msg err"><AlertCircle size={18} />{error}</p><button className="btn-outline block" onClick={() => void load()}><RefreshCw size={18} /> Coba Lagi</button></section>}
      {!error && rows.length > 0 && <>
        <section className="attendance-summary">
          <article><span>Total Catatan</span><b>{rows.length}</b></article>
          <article><span>Hadir</span><b>{counts.hadir || 0}</b></article>
          <article><span>Persentase Hadir</span><b>{presentPercent}%</b></article>
        </section>
        <section className="card attendance-counts">
          {Object.entries(statusLabels).filter(([key]) => counts[key]).map(([key, label]) => (
            <div key={key}><span className={'attendance-dot ' + statusClass[key]} />{label}<b>{counts[key]}</b></div>
          ))}
        </section>
        <section className="card">
          <div className="academic-section-head"><b>Catatan Kehadiran</b><span>{rows.length} Data</span></div>
          <div className="attendance-list">
            {rows.map(row => (
              <article className="attendance-row" key={row.id}>
                <span className={'attendance-status ' + (statusClass[row.status.toLowerCase()] || '')}>{statusLabels[row.status.toLowerCase()] || row.status}</span>
                <div><b>{dateLabel(row.tanggal)}</b><small>{subjectName(row.mapel)}</small></div>
              </article>
            ))}
          </div>
        </section>
      </>}
      {!error && rows.length === 0 && <section className="card empty-state"><span className="empty-icon"><Clock3 size={28} /></span><h3>Belum Ada Catatan Presensi</h3><p>Belum Ada Kehadiran Yang Tercatat Pada {periodLabel(period)}.</p><small><CheckCircle2 size={14} /> Akunmu Terhubung Ke Layanan Presensi Siswa</small></section>}
    </div>
  );
}
