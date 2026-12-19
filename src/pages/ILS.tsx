import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, ExternalLink, Headphones, LoaderCircle, RefreshCw, Video } from 'lucide-react';
import { createIlsMediaUrl, errMessage, fetchIlsMaterials } from '../lib/supabase';
import type { IlsCategory, IlsMaterial } from '../lib/supabase';
import './ILS.css';

const categories: { id: IlsCategory; label: string; description: string }[] = [
  { id: 'dzikir', label: 'Dzikir', description: 'Bacaan dzikir dan amalan harian' },
  { id: 'taharah', label: 'Taharah', description: 'Bersuci dan menjaga kebersihan' },
  { id: 'bacaan_salat', label: 'Bacaan Salat', description: 'Bacaan dalam pelaksanaan salat' },
  { id: 'doa', label: 'Doa', description: 'Doa dalam kehidupan sehari-hari' },
];

export default function ILS() {
  const [materials, setMaterials] = useState<IlsMaterial[]>([]);
  const [category, setCategory] = useState<IlsCategory>('dzikir');
  const [selected, setSelected] = useState<IlsMaterial | null>(null);
  const [mediaUrls, setMediaUrls] = useState<{ audio: string; video: string }>({ audio: '', video: '' });
  const [loading, setLoading] = useState(true);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setMaterials(await fetchIlsMaterials());
    } catch (e) {
      setError(errMessage(e, 'Materi ILS belum dapat dimuat.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    let active = true;
    setMediaUrls({ audio: '', video: '' });
    if (!selected) return () => { active = false; };
    const resolveMedia = async () => {
      setMediaLoading(true);
      try {
        const [audio, video] = await Promise.all([
          selected.audio_path ? createIlsMediaUrl(selected.audio_path) : Promise.resolve(''),
          selected.video_path ? createIlsMediaUrl(selected.video_path) : Promise.resolve(''),
        ]);
        if (active) setMediaUrls({ audio, video });
      } catch (e) {
        if (active) setError(errMessage(e, 'Media materi belum dapat dibuka.'));
      } finally {
        if (active) setMediaLoading(false);
      }
    };
    void resolveMedia();
    return () => { active = false; };
  }, [selected?.id]);

  const visibleMaterials = useMemo(
    () => materials.filter(item => item.kategori === category),
    [materials, category],
  );

  const openMaterial = (item: IlsMaterial) => {
    setError('');
    setMediaUrls({ audio: '', video: '' });
    setSelected(item);
    window.scrollTo({ top: 0 });
  };

  const backToList = () => {
    setSelected(null);
    setMediaUrls({ audio: '', video: '' });
    setError('');
  };

  if (loading) return <section className="card ils-loading"><LoaderCircle className="spin" size={24} /> Memuat Materi Islamic Life Skills…</section>;

  return (
    <div className="stack ils-page">
      {selected ? (
        <>
          <button className="ils-back" type="button" onClick={backToList}><ArrowLeft size={17} /> Kembali ke daftar materi</button>
          <section className="ils-detail">
            <span className="ils-kicker">{categories.find(item => item.id === selected.kategori)?.label || 'Materi ILS'}</span>
            <h2>{selected.judul}</h2>
            {selected.ringkasan && <p className="ils-summary">{selected.ringkasan}</p>}
            {selected.isi_arab && <div className="ils-content-block"><h3>Bacaan Arab</h3><p className="ils-arabic" dir="rtl" lang="ar">{selected.isi_arab}</p></div>}
            {selected.isi_latin && <div className="ils-content-block"><h3>Bacaan Latin</h3><p className="ils-latin">{selected.isi_latin}</p></div>}
            {selected.terjemahan && <div className="ils-content-block"><h3>Terjemahan</h3><p>{selected.terjemahan}</p></div>}
            {selected.penjelasan && <div className="ils-content-block"><h3>Penjelasan dan Praktik</h3><p>{selected.penjelasan}</p></div>}
          </section>
          {(selected.audio_path || selected.video_path || selected.video_url) && (
            <section className="card ils-media-card">
              <h3>Media Pembelajaran</h3>
              {mediaLoading && <p className="ils-muted"><LoaderCircle className="spin" size={16} /> Menyiapkan media…</p>}
              {selected.audio_path && mediaUrls.audio && <div className="ils-media-item"><span className="ils-media-icon"><Headphones size={19} /></span><div><b>Audio</b><audio controls preload="none" src={mediaUrls.audio}>Browser tidak mendukung pemutar audio.</audio></div></div>}
              {selected.video_path && mediaUrls.video && <div className="ils-media-item ils-video-item"><span className="ils-media-icon"><Video size={19} /></span><div><b>Video</b><video controls playsInline preload="metadata" src={mediaUrls.video}>Browser tidak mendukung pemutar video.</video></div></div>}
              {selected.video_url && <a className="ils-external-video" href={selected.video_url} target="_blank" rel="noreferrer"><ExternalLink size={17} /> Tonton video pembelajaran</a>}
            </section>
          )}
          {error && <p className="msg err" role="alert">{error}</p>}
        </>
      ) : (
        <>
          <section className="ils-intro">
            <span className="ils-intro-icon"><BookOpen size={25} /></span>
            <div><h2>Islamic Life Skills</h2><p>Materi keterampilan hidup Islami untuk dipelajari dan dipraktikkan.</p></div>
          </section>
          <div className="ils-category-list" aria-label="Kategori materi">
            {categories.map(item => (
              <button key={item.id} type="button" className={category === item.id ? 'ils-category active' : 'ils-category'} onClick={() => setCategory(item.id)}>
                <b>{item.label}</b><small>{item.description}</small>
              </button>
            ))}
          </div>
          {error ? (
            <section className="card ils-empty"><p className="msg err">{error}</p><button className="btn-outline block" type="button" onClick={() => void load()}><RefreshCw size={17} /> Coba Lagi</button></section>
          ) : visibleMaterials.length ? (
            <section className="card ils-material-list">
              <div className="ils-list-heading"><b>{categories.find(item => item.id === category)?.label}</b><span>{visibleMaterials.length} materi</span></div>
              {visibleMaterials.map((item, index) => (
                <button key={item.id} type="button" className="ils-material-item" onClick={() => openMaterial(item)}>
                  <span className="ils-material-number">{index + 1}</span>
                  <span className="ils-material-copy"><b>{item.judul}</b>{item.ringkasan && <small>{item.ringkasan}</small>}</span>
                  <ArrowLeft className="ils-material-arrow" size={17} />
                </button>
              ))}
            </section>
          ) : (
            <section className="card ils-empty"><BookOpen size={28} /><b>Materi Belum Tersedia</b><p>Materi kategori ini akan ditampilkan setelah admin menerbitkannya.</p></section>
          )}
        </>
      )}
    </div>
  );
}
