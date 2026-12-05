import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, LoaderCircle, Pencil, Save, UserRound, X } from 'lucide-react';
import { callFn, errMessage } from '../lib/supabase';
import './Profil.css';

type ProfileData = {
  id: number;
  nama: string;
  nis: string | null;
  nisn: string | null;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  jenis_kelamin: string | null;
  agama: string | null;
  status_dalam_keluarga: string | null;
  anak_ke: number | null;
  alamat: string | null;
  no_hp: string | null;
  asal_sekolah: string | null;
  tanggal_diterima: string | null;
  nama_ayah: string | null;
  nama_ibu: string | null;
  alamat_orang_tua: string | null;
  no_hp_wali: string | null;
  pekerjaan_ayah: string | null;
  pekerjaan_ibu: string | null;
  nama_wali: string | null;
  alamat_wali: string | null;
  pekerjaan_wali: string | null;
  kelas?: { nama?: string; tingkat?: number } | Array<{ nama?: string; tingkat?: number }> | null;
};

type EditableKey = Exclude<keyof ProfileData, 'id' | 'nama' | 'nis' | 'nisn' | 'kelas'>;
type FormData = Record<EditableKey, string>;

const fields: { key: EditableKey; label: string; type?: 'date' | 'number' | 'select'; options?: string[] }[] = [
  { key: 'tempat_lahir', label: 'Tempat lahir' },
  { key: 'tanggal_lahir', label: 'Tanggal lahir', type: 'date' },
  { key: 'jenis_kelamin', label: 'Jenis kelamin', type: 'select', options: ['L', 'P'] },
  { key: 'agama', label: 'Agama' },
  { key: 'status_dalam_keluarga', label: 'Status dalam keluarga' },
  { key: 'anak_ke', label: 'Anak ke-', type: 'number' },
  { key: 'alamat', label: 'Alamat tempat tinggal' },
  { key: 'no_hp', label: 'Nomor HP siswa' },
  { key: 'asal_sekolah', label: 'Asal sekolah' },
  { key: 'tanggal_diterima', label: 'Tanggal diterima', type: 'date' },
  { key: 'nama_ayah', label: 'Nama ayah' },
  { key: 'pekerjaan_ayah', label: 'Pekerjaan ayah' },
  { key: 'nama_ibu', label: 'Nama ibu' },
  { key: 'pekerjaan_ibu', label: 'Pekerjaan ibu' },
  { key: 'alamat_orang_tua', label: 'Alamat orang tua' },
  { key: 'nama_wali', label: 'Nama wali' },
  { key: 'pekerjaan_wali', label: 'Pekerjaan wali' },
  { key: 'no_hp_wali', label: 'Nomor HP wali' },
  { key: 'alamat_wali', label: 'Alamat wali' },
];

const editableKeys = fields.map(field => field.key);
const emptyForm = (): FormData => Object.fromEntries(editableKeys.map(key => [key, ''])) as FormData;
const toForm = (student: ProfileData): FormData => Object.fromEntries(
  editableKeys.map(key => [key, student[key] == null ? '' : String(student[key])]),
) as FormData;

function displayValue(value: string | number | null | undefined, key?: EditableKey) {
  if (value == null || value === '') return 'Belum diisi';
  if (key === 'jenis_kelamin') return value === 'L' ? 'Laki-laki' : value === 'P' ? 'Perempuan' : String(value);
  if (key === 'tanggal_lahir' || key === 'tanggal_diterima') {
    const date = new Date(`${value}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
    }
  }
  return String(value);
}

export default function Profil() {
  const [student, setStudent] = useState<ProfileData | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadProfile() {
    setLoading(true);
    setError('');
    try {
      const result = await callFn<{ student: ProfileData }>('student-profile', { action: 'get' });
      setStudent(result.student);
      setForm(toForm(result.student));
    } catch (err) {
      setError(errMessage(err, 'Biodata belum dapat ditampilkan. Silakan coba kembali.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadProfile(); }, []);

  function startEditing() {
    if (!student) return;
    setForm(toForm(student));
    setError('');
    setNotice('');
    setEditing(true);
  }

  function cancelEditing() {
    if (student) setForm(toForm(student));
    setEditing(false);
    setError('');
  }

  async function saveProfile() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const biodata = Object.fromEntries(editableKeys.map(key => [
        key,
        key === 'anak_ke' ? (form[key] === '' ? null : form[key]) : (form[key].trim() || null),
      ]));
      const result = await callFn<{ student: ProfileData; success: boolean }>(
        'student-profile', { action: 'save', biodata },
      );
      setStudent(result.student);
      setForm(toForm(result.student));
      setEditing(false);
      setNotice('Biodata berhasil disimpan.');
    } catch (err) {
      setError(errMessage(err, 'Biodata belum berhasil disimpan. Silakan coba kembali.'));
    } finally {
      setSaving(false);
    }
  }

  const classInfo = Array.isArray(student?.kelas) ? student?.kelas[0] : student?.kelas;

  if (loading) return <section className="card profile-loading"><LoaderCircle className="spin" size={24} /><span>Menyiapkan biodata siswa…</span></section>;

  if (!student) return (
    <section className="card">
      <p className="msg err"><AlertCircle size={18} />{error || 'Biodata belum tersedia.'}</p>
      <button className="btn-outline block" onClick={() => void loadProfile()}>Coba lagi</button>
    </section>
  );

  return (
    <div className="stack profile-page">
      <section className="card profile-heading">
        <span className="avatar-lg"><UserRound size={34} /></span>
        <div><h2>{student.nama}</h2><p className="muted">Kelas {classInfo?.nama || '—'}</p></div>
      </section>

      {notice && <p className="msg ok profile-feedback"><CheckCircle2 size={18} />{notice}</p>}
      {error && <p className="msg err profile-feedback"><AlertCircle size={18} />{error}</p>}

      <section className="profile-group">
        <div className="profile-section-title"><b>Identitas siswa</b><span>Data resmi dari sekolah</span></div>
        <article className="profile-identity-card">
          <div className="profile-identity-row"><span>NISN</span><b>{student.nisn || '—'}</b></div>
          <div className="profile-identity-row"><span>NIS</span><b>{student.nis || '—'}</b></div>
          <div className="profile-identity-row"><span>Kelas</span><b>{classInfo?.nama || '—'}</b></div>
        </article>
      </section>

      <section className="profile-group">
        <div className="profile-section-title"><b>Biodata dan keluarga</b><span>{editing ? 'Ubah informasi yang diperlukan' : 'Informasi pribadi dan keluarga siswa'}</span></div>
        <div className="profile-detail-grid">
          {fields.map(field => (
            <article className="profile-detail-card" key={field.key}>
              <label htmlFor={`profile-${field.key}`}><span className="profile-detail-label-text">{field.label}</span><span className="profile-detail-colon" aria-hidden="true">:</span></label>
              {editing ? (
                field.type === 'select' ? (
                  <select
                    id={`profile-${field.key}`}
                    value={form[field.key]}
                    onChange={e => setForm(current => ({ ...current, [field.key]: e.target.value }))}
                  >
                    <option value="">Pilih</option>
                    {field.options?.map(option => <option key={option} value={option}>{option === 'L' ? 'Laki-laki' : 'Perempuan'}</option>)}
                  </select>
                ) : (
                  <input
                    id={`profile-${field.key}`}
                    type={field.type || 'text'}
                    inputMode={field.type === 'number' ? 'numeric' : undefined}
                    min={field.type === 'number' ? 1 : undefined}
                    max={field.type === 'number' ? 99 : undefined}
                    value={form[field.key]}
                    onChange={e => setForm(current => ({ ...current, [field.key]: e.target.value }))}
                    placeholder={field.type === 'date' ? 'Pilih tanggal' : 'Belum diisi'}
                  />
                )
              ) : (
                <b className={form[field.key] ? '' : 'profile-empty-value'}>{displayValue(student[field.key], field.key)}</b>
              )}
            </article>
          ))}
        </div>
      </section>

      <div className="profile-actions">
        {editing ? (
          <>
            <button className="btn-outline" type="button" onClick={cancelEditing} disabled={saving}><X size={18} />Batal</button>
            <button className="btn-primary" type="button" onClick={() => void saveProfile()} disabled={saving}>
              {saving ? <LoaderCircle className="spin" size={19} /> : <Save size={19} />}
              {saving ? 'Menyimpan…' : 'Simpan perubahan'}
            </button>
          </>
        ) : (
          <button className="btn-primary block" type="button" onClick={startEditing}><Pencil size={18} />Edit Profil</button>
        )}
      </div>
      <p className="muted profile-note">Nama, NIS, NISN, dan kelas mengikuti data resmi sekolah. Jika ada yang keliru, hubungi admin sekolah.</p>
    </div>
  );
}
