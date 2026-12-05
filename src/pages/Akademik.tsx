import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, BookOpenCheck, GraduationCap, LoaderCircle, RefreshCw } from 'lucide-react';
import type { Student } from '../lib/supabase';
import { errMessage } from '../lib/supabase';
import { getStudentAcademic, subjectName, type GradeRow } from '../lib/studentAcademic';

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(date);
}
function scoreLabel(value: number | null) {
  return value == null ? '—' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(value));
}

export default function Akademik({ student }: { student: Student }) {
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [schoolYear, setSchoolYear] = useState<string | null>(null);
  const [semester, setSemester] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await getStudentAcademic();
      setGrades(data.grades || []);
      setSchoolYear(data.schoolYear);
      setSemester(data.semester);
    } catch (e) {
      setError(errMessage(e, 'Informasi akademik belum dapat dimuat. Silakan coba kembali.'));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const scored = useMemo(() => grades.filter(row => row.skor != null), [grades]);
  const average = scored.length ? scored.reduce((sum, row) => sum + Number(row.skor), 0) / scored.length : null;

  if (loading) return <section className="card academic-loading"><LoaderCircle className="spin" size={24} /> Menyiapkan informasi akademik…</section>;

  return (
    <div className="stack">
      <section className="academic-banner">
        <span className="academic-icon"><BookOpenCheck size={28} /></span>
        <div><h2>Informasi Akademik</h2><p>Hasil belajar dan nilai yang telah dicatat sekolah</p></div>
      </section>
      <section className="card academic-student">
        <div><small>Nama siswa</small><b>{student.name}</b></div>
        <div><small>Kelas</small><b>{student.className}</b></div>
        <div><small>Tahun ajaran</small><b>{schoolYear || 'Belum ditetapkan'}</b></div>
        <div><small>Semester</small><b>{semester || 'Belum ditetapkan'}</b></div>
      </section>
      {error && <section className="card"><p className="msg err"><AlertCircle size={18} />{error}</p><button className="btn-outline block" onClick={() => void load()}><RefreshCw size={18} /> Coba lagi</button></section>}
      {!error && <>
        <section className="grade-summary">
          <article><span>Jumlah nilai</span><b>{grades.length}</b></article>
          <article><span>Rata-rata nilai</span><b>{average == null ? '—' : scoreLabel(average)}</b></article>
        </section>
        <section className="card">
          <div className="academic-section-head"><b>Daftar nilai</b><span>{grades.length} catatan</span></div>
          {grades.length ? <div className="grade-list">
            {grades.map(row => (
              <article className="grade-row" key={row.id}>
                <span className="grade-icon"><GraduationCap size={20} /></span>
                <div><b>{row.nama_ujian || 'Penilaian'}</b><small>{subjectName(row.mapel)} · {dateLabel(row.created_at)}</small></div>
                <strong>{scoreLabel(row.skor)}</strong>
              </article>
            ))}
          </div> : <div className="empty-inline"><BookOpenCheck size={26} /><b>Belum ada nilai yang diterbitkan</b><p>Nilai akan muncul setelah guru memasukkan dan menyimpan hasil penilaianmu.</p></div>}
        </section>
      </>}
    </div>
  );
}
