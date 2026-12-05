import { useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, CheckCircle2, LoaderCircle, MessageSquareWarning, Send } from 'lucide-react';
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

function todayLocal() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export default function Pengaduan() {
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [rahasia, setRahasia] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError('');
    setSuccess('');
    try {
      const result = await callFn<{ success: boolean; complaintId: number; message: string }>(
        'student-complaint',
        { action: 'submit', category, title, description, eventDate: eventDate || null, location, rahasia },
      );
      setSuccess(`Pengaduan Berhasil Dikirim. Nomor Laporan: #${result.complaintId}.`);
      setCategory('');
      setTitle('');
      setDescription('');
      setEventDate('');
      setLocation('');
      setRahasia(false);
    } catch (err) {
      setError(errMessage(err, 'Pengaduan Belum Berhasil Dikirim. Silakan Coba Kembali.'));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="stack">
      <section className="card complaint-intro">
        <span className="avatar-lg"><MessageSquareWarning size={34} /></span>
        <div>
          <h2>Sampaikan Pengaduan</h2>
          <p className="muted">Laporkan Kejadian Atau Masalah Yang Perlu Mendapat Perhatian Pihak Sekolah.</p>
        </div>
      </section>

      <section className="card">
        <div className="profile-section-title">
          <b>Buat Laporan</b>
          <span>Pilih Kategori, Lalu Ceritakan Kejadian Dengan Jelas.</span>
        </div>
        {error && <p className="msg err"><AlertCircle size={18} />{error}</p>}
        {success && <p className="msg ok"><CheckCircle2 size={18} />{success}</p>}
        <form className="complaint-form" onSubmit={submit}>
          <label className="profile-field">
            <span>Kategori Pengaduan</span>
            <select value={category} onChange={e => setCategory(e.target.value)} required>
              <option value="">Pilih Kategori Pengaduan</option>
              {categories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <fieldset className="complaint-privacy"><legend>Sifat Laporan</legend><label><input type="radio" name="sifat-pengaduan" checked={!rahasia} onChange={() => setRahasia(false)} /> Biasa</label><label><input type="radio" name="sifat-pengaduan" checked={rahasia} onChange={() => setRahasia(true)} /> Rahasia <small>Nama Pelapor Tidak Dicantumkan Pada Daftar Laporan Admin.</small></label></fieldset>
          <label className="profile-field">
            <span>Judul Laporan</span>
            <input value={title} onChange={e => setTitle(e.target.value)} minLength={4} maxLength={120} required placeholder="Ringkas Pokok Pengaduan" />
          </label>
          <label className="profile-field">
            <span>Uraian Kejadian</span>
            <textarea value={description} onChange={e => setDescription(e.target.value)} minLength={10} maxLength={5000} required rows={6} placeholder="Ceritakan Apa Yang Terjadi. Hindari Menuliskan Informasi Yang Tidak Berkaitan." />
            <small>{description.length}/5000 karakter</small>
          </label>
          <div className="profile-fields">
            <label className="profile-field">
              <span>Tanggal Kejadian (Opsional)</span>
              <input type="date" value={eventDate} max={todayLocal()} onChange={e => setEventDate(e.target.value)} />
            </label>
            <label className="profile-field">
              <span>Lokasi Kejadian (Opsional)</span>
              <input value={location} onChange={e => setLocation(e.target.value)} maxLength={200} placeholder="Contoh: Ruang Kelas" />
            </label>
          </div>
          <div className="complaint-note">Laporan Dikirim Kepada Petugas Sekolah Yang Berwenang. {rahasia ? 'Identitas Anda Disembunyikan Pada Tampilan Daftar Laporan.' : 'Identitas Anda Dapat Dilihat Petugas Yang Berwenang.'}</div>
          <button className="btn-primary block" type="submit" disabled={sending || !category || title.trim().length < 4 || description.trim().length < 10}>
            {sending ? <LoaderCircle className="spin" size={20} /> : <Send size={20} />}
            {sending ? 'Mengirim Laporan…' : 'Kirim Pengaduan'}
          </button>
        </form>
      </section>
    </div>
  );
}
