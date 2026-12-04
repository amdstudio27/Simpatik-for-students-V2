import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, LoaderCircle, Save, UserRound } from 'lucide-react';
import { callFn, errMessage } from '../lib/supabase';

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

export default function Profil() {
  const [student, setStudent] = useState<ProfileData | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
    <div className="stack">
      <section className="card profile-heading">
        <span className="avatar-lg"><UserRound size={34} /></span>
        <div><h2>{student.nama}</h2><p className="muted">Kelas {classInfo?.nama || '—'}</p></div>
      </section>

      <section className="card">
        <div className="profile-section-title"><b>Identitas siswa</b><span>Data utama dari sekolah</span></div>
        <div className="profile-readonly"><span>NIS</span><b>{student.nis || '—'}</b></div>
        <div className="profile-readonly"><span>NISN</span><b>{student.nisn || '—'}</b></div>
        <div className="profile-readonly"><span>Kelas</span><b>{classInfo?.nama || '—'}</b></div>
      </section>

      <section className="card">
        <div className="profile-section-title"><b>Biodata dan keluarga</b><span>Periksa dan lengkapi data yang masih kosong</span></div>
        {error && <p className="msg err"><AlertCircle size={18} />{error}</p>}
        {notice && <p className="msg ok"><CheckCircle2 size={18} />{notice}</p>}
        <div className="profile-fields">
          {fields.map(field => (
            <label className="profile-field" key={field.key}>
              <span>{field.label}</span>
              {field.type === 'select' ? (
                <select value={form[field.key]} onChange={e => setForm(current => ({ ...current, [field.key]: e.target.value }))}>
                  <option value="">Pilih</option>
                  {field.options?.map(option => <option key={option} value={option}>{option === 'L' ? 'Laki-laki' : 'Perempuan'}</option>)}
                </select>
              ) : (
                <input
                  type={field.type || 'text'}
                  inputMode={field.type === 'number' ? 'numeric' : undefined}
                  min={field.type === 'number' ? 1 : undefined}
                  max={field.type === 'number' ? 99 : undefined}
                  value={form[field.key]}
                  onChange={e => setForm(current => ({ ...current, [field.key]: e.target.value }))}
                  placeholder={field.type === 'date' ? 'Pilih tanggal' : 'Belum diisi'}
                />
              )}
            </label>
          ))}
        </div>
        <button className="btn-primary block" onClick={() => void saveProfile()} disabled={saving}>
          {saving ? <LoaderCircle className="spin" size={20} /> : <Save size={20} />}
          {saving ? 'Menyimpan…' : 'Simpan biodata'}
        </button>
        <p className="muted profile-note">Nama, NIS, NISN, dan kelas mengikuti data resmi sekolah. Jika ada yang keliru, hubungi admin sekolah.</p>
      </section>
    </div>
  );
}
