import { useCallback, useEffect, useState } from 'react';
import { Bell, CalendarDays, LoaderCircle, RefreshCw } from 'lucide-react';
import { fetchStudentAnnouncements } from '../lib/supabase';
import type { StudentAnnouncement } from '../lib/supabase';

function formatDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

export default function Pengumuman() {
  const [items, setItems] = useState<StudentAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setItems(await fetchStudentAnnouncements()); }
    catch (err) { setError(err instanceof Error ? err.message : 'Pengumuman Belum Dapat Dimuat.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  return (
    <div className="stack announcement-page">
      <section className="card announcement-intro">
        <span className="announcement-intro-icon"><Bell size={23} /></span>
        <div><h2>Pengumuman Sekolah</h2><p>Informasi Resmi Dari SMP Islam Al-Wasi’</p></div>
        <button type="button" className="announcement-refresh" onClick={() => void load()} disabled={loading} aria-label="Muat Ulang Pengumuman">{loading ? <LoaderCircle className="spin" size={19} /> : <RefreshCw size={19} />}</button>
      </section>
      {loading && !items.length ? <section className="card announcement-empty"><LoaderCircle className="spin" size={25} /><b>Memuat Pengumuman…</b></section>
        : error ? <section className="card announcement-empty"><b>Pengumuman Belum Dapat Dimuat</b><p>{error}</p><button className="btn-outline" type="button" onClick={() => void load()}>Coba Lagi</button></section>
        : items.length ? items.map(item => <article className="card announcement-detail" key={item.id}>
          <div className="announcement-detail-top"><span>{item.kategori}</span><small><CalendarDays size={13} />{formatDate(item.diterbitkan_pada)}</small></div>
          <h2>{item.judul}</h2><p>{item.isi}</p>
          {item.kedaluwarsa_pada && <small className="announcement-expiry">Berlaku Sampai {formatDate(item.kedaluwarsa_pada)}</small>}
        </article>)
        : <section className="card announcement-empty"><span className="announcement-intro-icon"><Bell size={23} /></span><b>Belum Ada Pengumuman</b><p>Pengumuman Sekolah Yang Ditujukan Kepada Siswa Akan Muncul Di Sini.</p></section>}
    </div>
  );
}
