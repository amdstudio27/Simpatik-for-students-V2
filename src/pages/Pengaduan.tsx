import { useState } from 'react';
import PengaduanRiwayat from '../components/PengaduanRiwayat';
import type { FormEvent } from 'react';
import { AlertCircle, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, LoaderCircle, Send } from 'lucide-react';
import { callFn, errMessage } from '../lib/supabase';

const categories = [
  { value: 'bullying', label: 'Perundungan (Bullying)' },
  { value: 'kekerasan', label: 'Kekerasan' },
  { value: 'pelecehan', label: 'Pelecehan' },
  { value: 'sosial', label: 'Masalah Sosial' },
  { value: 'pungutan', label: 'Pungutan' },
  { value: 'fasilitas', label: 'Fasilitas Sekolah' },
  { value: 'lainnya', label: 'Lainnya' },
];

const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function todayLocal() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

function formatDate(value: string) {
  if (!value) return '';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(value + 'T00:00:00'));
}

export default function Pengaduan() {
  const [activeMenu, setActiveMenu] = useState<'buat' | 'riwayat'>('buat');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [rahasia, setRahasia] = useState<boolean | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const selectedCategory = categories.find(item => item.value === category);
  const now = new Date();
  const today = todayLocal();
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(visibleMonth);
  const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
  const leadingDays = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
  const calendarCells: (Date | null)[] = [
    ...Array.from({ length: leadingDays }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), index + 1)),
  ];
  const canGoNextMonth = visibleMonth.getFullYear() < now.getFullYear()
    || (visibleMonth.getFullYear() === now.getFullYear() && visibleMonth.getMonth() < now.getMonth());

  function toggleCalendar() {
    if (!calendarOpen) {
      const base = eventDate ? new Date(eventDate + 'T00:00:00') : new Date();
      setVisibleMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    }
    setCalendarOpen(open => !open);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!category || rahasia === null || description.trim().length < 10) {
      setError('Lengkapi laporan terlebih dahulu: pilih kategori pengaduan, tentukan sifat laporan, dan isi uraian kejadian minimal 10 karakter.');
      return;
    }
    setSending(true);
    setError('');
    setSuccess('');
    try {
      const result = await callFn<{ success: boolean; complaintId: number; message: string }>(
        'student-complaint',
        { action: 'submit', category, title: selectedCategory?.label ?? category, description, eventDate: eventDate || null, location, rahasia },
      );
      setSuccess(`Pengaduan Berhasil Dikirim. Nomor Laporan: #${result.complaintId}.`);
      setCategory('');
      setDescription('');
      setEventDate('');
      setLocation('');
      setRahasia(null);
      setCalendarOpen(false);
    } catch (err) {
      setError(errMessage(err, 'Pengaduan Belum Berhasil Dikirim. Silakan Coba Kembali.'));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="stack">
      <div className="complaint-menu-tabs" role="tablist" aria-label="Menu pengaduan">
        <button type="button" role="tab" aria-selected={activeMenu === 'buat'} className={activeMenu === 'buat' ? 'active' : ''} onClick={() => setActiveMenu('buat')}>Buat Pengaduan</button>
        <button type="button" role="tab" aria-selected={activeMenu === 'riwayat'} className={activeMenu === 'riwayat' ? 'active' : ''} onClick={() => setActiveMenu('riwayat')}>Riwayat Pengaduan</button>
      </div>
      {activeMenu === 'buat' && (
      <section className="card">
        <div className="profile-section-title">
          <b>Buat Laporan Pengaduan</b>
          <span>Pilih kategori pengaduan, lalu ceritakan kejadian dengan jelas.</span>
        </div>
        {error && <p className="msg err"><AlertCircle size={18} />{error}</p>}
        {success && (
          <div className="complaint-success-overlay" onClick={() => setSuccess('')}>
            <section className="complaint-success-dialog" role="dialog" aria-modal="true" aria-labelledby="complaint-success-title" onClick={e => e.stopPropagation()}>
              <div className="complaint-success-icon"><CheckCircle2 size={34} /></div>
              <h2 id="complaint-success-title">Pengaduan Anda Telah Terkirim</h2>
              <p>{success}</p>
              <button className="btn-primary block" type="button" onClick={() => setSuccess('')}>Tutup</button>
            </section>
          </div>
        )}
        <form className="complaint-form" noValidate onSubmit={submit}>
          <label className="profile-field">
            <span>Kategori Pengaduan</span>
            <select value={category} onChange={e => setCategory(e.target.value)} required>
              <option value="">Pilih Kategori Pengaduan</option>
              {categories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <fieldset className="complaint-privacy">
            <legend>Sifat laporan</legend>
            <label>
              <input type="radio" name="sifat-pengaduan" checked={rahasia === false} onChange={() => setRahasia(false)} required />
              <span>Biasa<small>Nama pelapor tercantum pada daftar laporan admin.</small></span>
            </label>
            <label>
              <input type="radio" name="sifat-pengaduan" checked={rahasia === true} onChange={() => setRahasia(true)} />
              <span>Rahasia<small>Nama pelapor tidak dicantumkan pada daftar laporan admin.</small></span>
            </label>
          </fieldset>
          <label className="profile-field">
            <span>Uraian Kejadian</span>
            <textarea value={description} onChange={e => setDescription(e.target.value)} minLength={10} maxLength={5000} required rows={6} placeholder="Ceritakan Apa Yang Terjadi. Hindari Menuliskan Informasi Yang Tidak Berkaitan." />
            <small>{description.length}/5000 karakter</small>
          </label>
          <div className="profile-fields">
            <div className="profile-field">
              <span>Tanggal Kejadian (Opsional)</span>
              <div className="complaint-date-wrap">
                <button className="complaint-date-trigger" type="button" onClick={toggleCalendar} aria-expanded={calendarOpen} aria-haspopup="dialog">
                  <CalendarDays size={19} />
                  <span>{eventDate ? formatDate(eventDate) : 'Pilih Tanggal Kejadian'}</span>
                </button>
                {calendarOpen && (
                  <div className="complaint-calendar-overlay" onClick={() => setCalendarOpen(false)}>
                    <div className="complaint-calendar" role="dialog" aria-modal="true" aria-label="Pilih tanggal kejadian" onClick={e => e.stopPropagation()}>
                      <div className="complaint-calendar-head">
                        <button type="button" aria-label="Bulan sebelumnya" onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))}><ChevronLeft size={19} /></button>
                        <b>{monthLabel}</b>
                        <button type="button" aria-label="Bulan berikutnya" disabled={!canGoNextMonth} onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))}><ChevronRight size={19} /></button>
                      </div>
                      <div className="complaint-calendar-grid complaint-calendar-weekdays">
                        {weekdays.map(day => <span key={day}>{day}</span>)}
                      </div>
                      <div className="complaint-calendar-grid complaint-calendar-days">
                        {calendarCells.map((date, index) => {
                          if (!date) return <span className="complaint-calendar-blank" key={'blank-' + index} />;
                          const value = localDateKey(date);
                          const isSelected = value === eventDate;
                          const isToday = value === today;
                          return (
                            <button
                              type="button"
                              key={value}
                              className={['complaint-calendar-day', isSelected ? 'selected' : '', isToday ? 'today' : ''].filter(Boolean).join(' ')}
                              disabled={value > today}
                              aria-pressed={isSelected}
                              onClick={() => { setEventDate(value); setCalendarOpen(false); }}
                            >
                              {date.getDate()}
                            </button>
                          );
                        })}
                      </div>
                      <div className="complaint-calendar-foot">
                        <button type="button" onClick={() => { setEventDate(''); setCalendarOpen(false); }}>Hapus Tanggal</button>
                        <button type="button" onClick={() => { setVisibleMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setEventDate(today); setCalendarOpen(false); }}>Hari Ini</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <label className="profile-field">
              <span>Lokasi Kejadian (Opsional)</span>
              <input value={location} onChange={e => setLocation(e.target.value)} maxLength={200} placeholder="Contoh: Ruang Kelas" />
            </label>
          </div>
          <button className="btn-primary block" type="submit" disabled={sending}>
            {sending ? <LoaderCircle className="spin" size={20} /> : <Send size={20} />}
            {sending ? 'Mengirim Laporan…' : 'Kirim Pengaduan'}
          </button>
        </form>
      </section>
      )}
      {activeMenu === 'riwayat' && <PengaduanRiwayat />}
    </div>
  );
}
