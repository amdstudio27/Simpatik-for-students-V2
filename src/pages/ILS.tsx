import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, ExternalLink, Headphones, LoaderCircle, RefreshCw, Video } from 'lucide-react';
import { createIlsMediaUrl, errMessage, fetchIlsMaterials } from '../lib/supabase';
import { getCachedIlsVideo, cacheIlsVideo } from '../lib/ilsMediaCache';
import type { IlsCategory, IlsMaterial } from '../lib/supabase';
import './ILS.css';

const categories: { id: IlsCategory; label: string; description: string }[] = [
  { id: 'dzikir', label: 'Dzikir', description: 'Bacaan dzikir dan amalan harian' },
  { id: 'taharah', label: 'Taharah', description: 'Bersuci dan menjaga kebersihan' },
  { id: 'bacaan_salat', label: 'Bacaan Salat', description: 'Bacaan dalam pelaksanaan salat' },
  { id: 'doa', label: 'Doa', description: 'Doa dalam kehidupan sehari-hari' },
];

function pauseOtherIlsVideos(activeVideo: HTMLVideoElement) {
  document.querySelectorAll<HTMLVideoElement>('.ils-page video').forEach(video => {
    if (video !== activeVideo && !video.paused) video.pause();
  });
}

function IlsAdditionalVideoCard({ material }: { material: IlsMaterial }) {
  const [mediaUrl, setMediaUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<number | null>(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const objectUrl = useRef('');

  useEffect(() => {
    let active = true;
    const resolveVideo = async () => {
      try {
        const [signedUrl, cached] = await Promise.all([
          material.video_path ? createIlsMediaUrl(material.video_path) : Promise.resolve(''),
          material.video_path ? getCachedIlsVideo(`${material.id}:${material.video_path}`) : Promise.resolve(null),
        ]);
        if (!active) return;
        setMediaUrl(signedUrl);
        if (cached) {
          const localUrl = URL.createObjectURL(cached);
          objectUrl.current = localUrl;
          setVideoUrl(localUrl);
          setReady(true);
          setMessage('Video tersimpan di perangkat. Tekan Play untuk memutar.');
        }
      } catch (e) {
        if (active) setError(errMessage(e, 'Video belum dapat dibuka.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void resolveVideo();
    return () => {
      active = false;
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = '';
    };
  }, [material.id, material.video_path]);

  const prepareVideo = async () => {
    if (!material.video_path || downloading || ready) return;
    setDownloading(true);
    setProgress(0);
    setMessage('Mengunduh konten…');
    setError('');
    try {
      const cacheKey = `${material.id}:${material.video_path}`;
      let blob = await getCachedIlsVideo(cacheKey);
      if (!blob) {
        const response = await fetch(mediaUrl || await createIlsMediaUrl(material.video_path));
        if (!response.ok) throw new Error('Unduhan video gagal. Periksa koneksi lalu coba lagi.');
        const total = Number(response.headers.get('content-length')) || 0;
        if (response.body) {
          const reader = response.body.getReader();
          const chunks: ArrayBuffer[] = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunkCopy = new Uint8Array(value.byteLength);
            chunkCopy.set(value);
            chunks.push(chunkCopy.buffer);
            received += value.byteLength;
            setProgress(total > 0 ? Math.min(100, Math.round((received / total) * 100)) : null);
          }
          blob = new Blob(chunks, { type: response.headers.get('content-type') || 'video/mp4' });
        } else {
          blob = await response.blob();
          setProgress(100);
        }
        try {
          await cacheIlsVideo(cacheKey, blob);
          setMessage('Unduhan selesai. Video diputar dan disimpan di perangkat.');
        } catch {
          setMessage('Unduhan selesai. Video siap diputar, tetapi tidak dapat disimpan secara lokal.');
        }
      } else {
        setProgress(100);
        setMessage('Video dimuat dari penyimpanan perangkat.');
      }
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      const localUrl = URL.createObjectURL(blob);
      objectUrl.current = localUrl;
      setVideoUrl(localUrl);
      setReady(true);
      window.setTimeout(() => { void videoRef.current?.play().catch(() => undefined); }, 0);
    } catch (e) {
      setMessage('');
      setError(errMessage(e, 'Video belum dapat diunduh.'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="card ils-media-card">
      <h3>{material.judul === 'Bacaan Doa Iftitah' ? 'Video Bacaan Doa Iftitah 1' : 'Video Bacaan Doa Iftitah 2'}</h3>
      {loading && <p className="ils-muted"><LoaderCircle className="spin" size={16} /> Menyiapkan media…</p>}
      {mediaUrl && <div className="ils-media-item ils-video-item"><span className="ils-media-icon"><Video size={19} /></span><div><b>Video</b><video ref={videoRef} controls playsInline preload="none" src={videoUrl || mediaUrl} onPlay={event => { pauseOtherIlsVideos(event.currentTarget); if (!ready) { event.currentTarget.pause(); void prepareVideo(); } }}>Browser tidak mendukung pemutar video.</video>{downloading && <div className="ils-video-download" role="status"><span>Mengunduh konten…</span><div className="ils-video-progress"><span className={progress === null ? 'indeterminate' : ''} style={progress === null ? undefined : { width: `${progress}%` }} /></div>{progress !== null && <small>{progress}%</small>}</div>}{message && !downloading && <small className="ils-video-message" role="status">{message}</small>}</div></div>}
      {error && <p className="msg err" role="alert">{error}</p>}
    </section>
  );
}

export default function ILS({ onTitleChange, onBackHandlerChange }: { onTitleChange: (title: string) => void; onBackHandlerChange: (handler: (() => void) | null) => void }) {
  const [materials, setMaterials] = useState<IlsMaterial[]>([]);
  const [category, setCategory] = useState<IlsCategory>('dzikir');
  const [selected, setSelected] = useState<IlsMaterial | null>(null);
  const [mediaUrls, setMediaUrls] = useState<{ audio: string; video: string }>({ audio: '', video: '' });
  const [loading, setLoading] = useState(true);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [videoDownloading, setVideoDownloading] = useState(false);
  const [videoProgress, setVideoProgress] = useState<number | null>(0);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoReady, setVideoReady] = useState(false);
  const [autoPlayAfterDownload, setAutoPlayAfterDownload] = useState(false);
  const [videoMessage, setVideoMessage] = useState('');
  const [error, setError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoObjectUrl = useRef('');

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
    setVideoUrl('');
    setVideoReady(false);
    setAutoPlayAfterDownload(false);
    setVideoMessage('');
    setVideoProgress(0);
    if (videoObjectUrl.current) {
      URL.revokeObjectURL(videoObjectUrl.current);
      videoObjectUrl.current = '';
    }
    if (!selected) return () => { active = false; };
    const resolveMedia = async () => {
      setMediaLoading(true);
      try {
        const [audio, video, cached] = await Promise.all([
          selected.audio_path ? createIlsMediaUrl(selected.audio_path) : Promise.resolve(''),
          selected.video_path ? createIlsMediaUrl(selected.video_path) : Promise.resolve(''),
          selected.video_path ? getCachedIlsVideo(`${selected.id}:${selected.video_path}`) : Promise.resolve(null),
        ]);
        if (active) {
          setMediaUrls({ audio, video });
          if (cached) {
            const localUrl = URL.createObjectURL(cached);
            videoObjectUrl.current = localUrl;
            setVideoUrl(localUrl);
            setVideoReady(true);
            setVideoMessage('Video tersimpan di perangkat. Tekan Play untuk memutar.');
          }
        }
      } catch (e) {
        if (active) setError(errMessage(e, 'Media materi belum dapat dibuka.'));
      } finally {
        if (active) setMediaLoading(false);
      }
    };
    void resolveMedia();
    return () => {
      active = false;
      if (videoObjectUrl.current) {
        URL.revokeObjectURL(videoObjectUrl.current);
        videoObjectUrl.current = '';
      }
    };
  }, [selected?.id]);

  useEffect(() => {
    if (autoPlayAfterDownload && videoReady && videoUrl) {
      void videoRef.current?.play().catch(() => undefined);
      setAutoPlayAfterDownload(false);
    }
  }, [autoPlayAfterDownload, videoReady, videoUrl]);

  const visibleMaterials = useMemo(
    () => materials.filter(item => item.kategori === category && item.judul !== 'Bacaan Doa Iftitah 2'),
    [materials, category],
  );

  const openMaterial = (item: IlsMaterial) => {
    setError('');
    setMediaUrls({ audio: '', video: '' });
    setSelected(item);
    window.scrollTo({ top: 0 });
  };

  const prepareVideo = async () => {
    if (!selected?.video_path || videoDownloading || videoReady) return;
    setVideoDownloading(true);
    setVideoProgress(0);
    setVideoMessage('Mengunduh konten…');
    setError('');
    try {
      const cacheKey = `${selected.id}:${selected.video_path}`;
      let blob = await getCachedIlsVideo(cacheKey);
      if (!blob) {
        const signedUrl = mediaUrls.video || await createIlsMediaUrl(selected.video_path);
        const response = await fetch(signedUrl);
        if (!response.ok) throw new Error('Unduhan video gagal. Periksa koneksi lalu coba lagi.');
        const total = Number(response.headers.get('content-length')) || 0;
        if (response.body) {
          const reader = response.body.getReader();
          const chunks: ArrayBuffer[] = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunkCopy = new Uint8Array(value.byteLength);
            chunkCopy.set(value);
            chunks.push(chunkCopy.buffer);
            received += value.byteLength;
            if (total > 0) setVideoProgress(Math.min(100, Math.round((received / total) * 100)));
            else setVideoProgress(null);
          }
          blob = new Blob(chunks, { type: response.headers.get('content-type') || 'video/mp4' });
        } else {
          blob = await response.blob();
          setVideoProgress(100);
        }
        try {
          await cacheIlsVideo(cacheKey, blob);
          setVideoMessage('Unduhan selesai. Video diputar dan disimpan di perangkat.');
        } catch {
          setVideoMessage('Unduhan selesai. Video siap diputar, tetapi tidak dapat disimpan secara lokal.');
        }
      } else {
        setVideoProgress(100);
        setVideoMessage('Video dimuat dari penyimpanan perangkat.');
      }
      if (videoObjectUrl.current) URL.revokeObjectURL(videoObjectUrl.current);
      const localUrl = URL.createObjectURL(blob);
      videoObjectUrl.current = localUrl;
      setVideoUrl(localUrl);
      setVideoReady(true);
      setAutoPlayAfterDownload(true);
    } catch (e) {
      setVideoMessage('');
      setError(errMessage(e, 'Video belum dapat diunduh.'));
    } finally {
      setVideoDownloading(false);
    }
  };

  const backToList = () => {
    setSelected(null);
    setMediaUrls({ audio: '', video: '' });
    setError('');
  };

  useEffect(() => {
    onTitleChange(selected?.judul || 'Islamic Life Skills');
    onBackHandlerChange(selected ? backToList : null);
    return () => {
      onTitleChange('');
      onBackHandlerChange(null);
    };
  }, [selected, onTitleChange, onBackHandlerChange]);

  if (loading) return <section className="card ils-loading"><LoaderCircle className="spin" size={24} /> Memuat Materi Islamic Life Skills…</section>;

  return (
    <div className="stack ils-page">
      {selected ? (
        <>
          {selected.judul !== 'Bacaan Doa Iftitah' && (
            <section className="ils-detail">
              <span className="ils-kicker">{categories.find(item => item.id === selected.kategori)?.label || 'Materi ILS'}</span>
              <h2>{selected.judul}</h2>
              {selected.ringkasan && <p className="ils-summary">{selected.ringkasan}</p>}
              {selected.isi_arab && <div className="ils-content-block"><h3>Bacaan Arab</h3><p className="ils-arabic" dir="rtl" lang="ar">{selected.isi_arab}</p></div>}
              {selected.isi_latin && <div className="ils-content-block"><h3>Bacaan Latin</h3><p className="ils-latin">{selected.isi_latin}</p></div>}
              {selected.terjemahan && <div className="ils-content-block"><h3>Terjemahan</h3><p>{selected.terjemahan}</p></div>}
              {selected.penjelasan && <div className="ils-content-block"><h3>Penjelasan dan Praktik</h3><p>{selected.penjelasan}</p></div>}
            </section>
          )}
          {(selected.audio_path || selected.video_path || selected.video_url) && (
            <section className="card ils-media-card">
              <h3>{selected.judul === 'Bacaan Doa Iftitah' ? 'Video Bacaan Doa Iftitah 1' : 'Media Pembelajaran'}</h3>
              {mediaLoading && <p className="ils-muted"><LoaderCircle className="spin" size={16} /> Menyiapkan media…</p>}
              {selected.audio_path && mediaUrls.audio && <div className="ils-media-item"><span className="ils-media-icon"><Headphones size={19} /></span><div><b>Audio</b><audio controls preload="none" src={mediaUrls.audio}>Browser tidak mendukung pemutar audio.</audio></div></div>}
              {selected.video_path && mediaUrls.video && <div className="ils-media-item ils-video-item"><span className="ils-media-icon"><Video size={19} /></span><div><b>Video</b><video ref={videoRef} controls playsInline preload="none" src={videoUrl || mediaUrls.video} onPlay={event => { pauseOtherIlsVideos(event.currentTarget); if (!videoReady) { event.currentTarget.pause(); void prepareVideo(); } }}>Browser tidak mendukung pemutar video.</video>{videoDownloading && <div className="ils-video-download" role="status"><span>Mengunduh konten…</span><div className="ils-video-progress"><span className={videoProgress === null ? 'indeterminate' : ''} style={videoProgress === null ? undefined : { width: `${videoProgress}%` }} /></div>{videoProgress !== null && <small>{videoProgress}%</small>}</div>}{videoMessage && !videoDownloading && <small className="ils-video-message" role="status">{videoMessage}</small>}</div></div>}
              {selected.video_url && <a className="ils-external-video" href={selected.video_url} target="_blank" rel="noreferrer"><ExternalLink size={17} /> Tonton video pembelajaran</a>}
            </section>
          )}
          {selected.judul === 'Bacaan Doa Iftitah' && materials.find(item => item.judul === 'Bacaan Doa Iftitah 2' && item.kategori === selected.kategori && item.video_path) && (
            <IlsAdditionalVideoCard material={materials.find(item => item.judul === 'Bacaan Doa Iftitah 2' && item.kategori === selected.kategori && item.video_path)!} />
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
          ) : category === 'bacaan_salat' ? (
            materials.some(item => item.kategori === 'bacaan_salat' && item.video_path) ? (
              <div className="stack">
                {materials.filter(item => item.kategori === 'bacaan_salat' && item.video_path).map(item => (
                  <IlsAdditionalVideoCard key={item.id} material={item} />
                ))}
              </div>
            ) : (
              <section className="card ils-empty"><BookOpen size={28} /><b>Video Belum Tersedia</b><p>Video Bacaan Salat belum tersedia.</p></section>
            )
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
