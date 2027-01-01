import { useEffect, useRef, useState } from 'react';
import { AlertCircle, BookOpenCheck, CheckCircle2, ChevronLeft, ChevronRight, GraduationCap, LoaderCircle, Pencil, Save, UserRound, Users, X } from 'lucide-react';
import { callFn, errMessage } from '../lib/supabase';
import { fetchProfile, getCachedProfile, setCachedProfile } from '../lib/profileCache';
import Presensi from './Presensi';
import Akademik from './Akademik';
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
  { key: 'tempat_lahir', label: 'Tempat Lahir' },
  { key: 'tanggal_lahir', label: 'Tanggal Lahir', type: 'date' },
  { key: 'jenis_kelamin', label: 'Jenis Kelamin', type: 'select', options: ['L', 'P'] },
  { key: 'agama', label: 'Agama' },
  { key: 'status_dalam_keluarga', label: 'Status Dalam Keluarga' },
  { key: 'anak_ke', label: 'Anak Ke-', type: 'number' },
  { key: 'alamat', label: 'Alamat Tempat Tinggal' },
  { key: 'no_hp', label: 'Nomor HP Siswa' },
  { key: 'asal_sekolah', label: 'Asal Sekolah' },
  { key: 'tanggal_diterima', label: 'Tanggal Diterima', type: 'date' },
  { key: 'nama_ayah', label: 'Nama Ayah' },
  { key: 'pekerjaan_ayah', label: 'Pekerjaan Ayah' },
  { key: 'nama_ibu', label: 'Nama Ibu' },
  { key: 'pekerjaan_ibu', label: 'Pekerjaan Ibu' },
  { key: 'alamat_orang_tua', label: 'Alamat Orang Tua' },
  { key: 'nama_wali', label: 'Nama Wali' },
  { key: 'pekerjaan_wali', label: 'Pekerjaan Wali' },
  { key: 'no_hp_wali', label: 'Nomor HP Wali' },
  { key: 'alamat_wali', label: 'Alamat Wali' },
];

const mainMenu = [
  { id: 'Biodata', desc: 'Data Diri Dan Keluarga', icon: UserRound },
  { id: 'Akademik', desc: 'Presensi, Nilai, Jurnal, Dan Rapor', icon: GraduationCap },
  { id: 'Kesiswaan', desc: 'Informasi Kesiswaan', icon: Users },
] as const;
const academicTabs = ['Presensi', 'Nilai', 'Jurnal', 'Rapor Siswa'] as const;

const editableKeys = fields.map(field => field.key);
const emptyForm = (): FormData => Object.fromEntries(editableKeys.map(key => [key, ''])) as FormData;
const toForm = (student: ProfileData): FormData => Object.fromEntries(
  editableKeys.map(key => [key, student[key] == null ? '' : String(student[key])]),
) as FormData;

function displayValue(value: string | number | null | undefined, key?: EditableKey) {
  if (value == null || value === '') return 'Belum Diisi';
  if (key === 'jenis_kelamin') return value === 'L' ? 'Laki-laki' : value === 'P' ? 'Perempuan' : String(value);
  if (key === 'tanggal_lahir' || key === 'tanggal_diterima') {
    const date = new Date(`${value}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
    }
  }
  return String(value);
}

function ComingSoon({ title, text }: { title: string; text: string }) {
  return <section className="card empty-state"><h3>{title}</h3><p>{text}</p></section>;
}

export default function Profil({ onSectionChange }: { onSectionChange?: (title: string | null) => void }) {
  const [tab, setTab] = useState<(typeof mainMenu)[number]['id'] | null>(null);
  const [academicTab, setAcademicTab] = useState<(typeof academicTabs)[number]>('Presensi');
  const [student, setStudent] = useState<ProfileData | null>(() => getCachedProfile<ProfileData>());
  const [form, setForm] = useState<FormData>(() => {
    const cached = getCachedProfile<ProfileData>();
    return cached ? toForm(cached) : emptyForm();
  });
  const [loading, setLoading] = useState(() => !getCachedProfile<ProfileData>());
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const editingRef = useRef(false);
  editingRef.current = editing;

  // Data tersimpan langsung tampil; pembaruan dari server berjalan di belakang layar.
  async function loadProfile() {
    setLoading(!getCachedProfile<ProfileData>());
    setError('');
    try {
      const result = await fetchProfile<ProfileData>();
      setStudent(result);
      if (!editingRef.current) setForm(toForm(result));
    } catch (err) {
      setError(errMessage(err, 'Biodata Belum Dapat Ditampilkan. Silakan Coba Kembali.'));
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
    setConfirming(false);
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
      setCachedProfile(result.student);
      setStudent(result.student);
      setForm(toForm(result.student));
      setEditing(false);
      setNotice('Biodata Berhasil Disimpan.');
    } catch (err) {
      setError(errMessage(err, 'Biodata Belum Berhasil Disimpan. Silakan Coba Kembali.'));
    } finally {
      setSaving(false);
    }
  }

  const classInfo = Array.isArray(student?.kelas) ? student?.kelas[0] : student?.kelas;

  if (loading) return <section className="card profile-loading"><LoaderCircle className="spin" size={24} /><span>Menyiapkan biodata siswa…</span></section>;

  if (!student) return (
    <section className="card">
      <p className="msg err"><AlertCircle size={18} />{error || 'Biodata Belum Tersedia.'}</p>
      <button className="btn-outline block" onClick={() => void loadProfile()}>Coba lagi</button>
    </section>
  );

  return (
    <div className="stack profile-page">
      <section className="profile-hero" aria-label="Profil Siswa">
        <img
          className="profile-hero-image"
          src="/Desain%20tanpa%20judul_20270101_075450_0000.svg"
          alt=""
          loading="eager"
          decoding="sync"
        />
        <div className="profile-hero-overlay">
          <h2 className="profile-hero-name">{student.nama}</h2>
          <p className="profile-hero-class">Kelas {classInfo?.nama || '—'}</p>
        </div>
      </section>

      {tab === null && mainMenu.map(({ id, desc, icon: Icon }) => (
        <button key={id} type="button" className="action" onClick={() => { setTab(id); onSectionChange?.(id); }}>
          <Icon size={23} />
          <span><b>{id}</b><small>{desc}</small></span>
          <ChevronRight size={19} />
        </button>
      ))}

      {tab !== null && <button type="button" className="exam-back" disabled={editing} onClick={() => { setTab(null); onSectionChange?.(null); }}><ChevronLeft size={18} />Kembali</button>}

      {tab === 'Akademik' && <>
        <div className="complaint-menu-tabs" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          {academicTabs.map(item => <button key={item} type="button" className={academicTab === item ? 'active' : ''} aria-pressed={academicTab === item} onClick={() => setAcademicTab(item)}>{item}</button>)}
        </div>
        {academicTab === 'Presensi' && <Presensi />}
        {academicTab === 'Nilai' && <Akademik student={{ id: String(student.id), name: student.nama, className: classInfo?.nama || '—', nis: student.nis || '', nisn: student.nisn || '', gender: student.jenis_kelamin || '' }} />}
        {academicTab === 'Jurnal' && <div className="stack"><section className="academic-banner"><span className="academic-icon"><BookOpenCheck size={28} /></span><div><h2>Jurnal Siswa</h2><p>Catatan Kegiatan Dan Pembelajaran Siswa</p></div></section><ComingSoon title="Jurnal Siswa" text="Catatan Jurnal Belum Tersedia." /></div>}
        {academicTab === 'Rapor Siswa' && <div className="stack"><section className="academic-banner"><span className="academic-icon"><GraduationCap size={28} /></span><div><h2>Rapor Siswa</h2><p>Hasil Belajar Dan Perkembangan Siswa</p></div></section><ComingSoon title="Rapor Siswa" text="Rapor Belum Diterbitkan." /></div>}
      </>}

      {tab === 'Kesiswaan' && <ComingSoon title="Kesiswaan" text="Informasi Kesiswaan Sedang Disiapkan." />}

      {tab === 'Biodata' && <>
        {notice && <p className="msg ok profile-feedback"><CheckCircle2 size={18} />{notice}</p>}
        {error && <p className="msg err profile-feedback"><AlertCircle size={18} />{error}</p>}

        <section className="profile-group">
          <div className="profile-section-title"><b>Identitas Siswa</b><span>Data Resmi Dari Sekolah</span></div>
          <article className="profile-identity-card">
            <div className="profile-identity-row"><span>NISN</span><b>{student.nisn || '—'}</b></div>
            <div className="profile-identity-row"><span>NIS</span><b>{student.nis || '—'}</b></div>
            <div className="profile-identity-row"><span>Kelas</span><b>{classInfo?.nama || '—'}</b></div>
          </article>
        </section>

        <section className="profile-group">
          <div className="profile-section-title"><b>Biodata Dan Keluarga</b><span>{editing ? 'Ubah Informasi Yang Diperlukan' : 'Informasi Pribadi Dan Keluarga Siswa'}</span></div>
          <div className="profile-detail-grid">
            {fields.map(field => (
              <article className={`profile-detail-card${field.key === 'asal_sekolah' ? ' profile-school-field' : ''}`} key={field.key}>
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
                      placeholder={field.type === 'date' ? 'Pilih Tanggal' : 'Belum Diisi'}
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
              <button className="btn-primary" type="button" onClick={() => setConfirming(true)} disabled={saving}>
                {saving ? <LoaderCircle className="spin" size={19} /> : <Save size={19} />}
                {saving ? 'Menyimpan…' : 'Simpan Perubahan'}
              </button>
            </>
          ) : (
            <button className="btn-primary block" type="button" onClick={startEditing}><Pencil size={18} />Edit Profil</button>
          )}
        </div>
        {confirming && (
          <div className="exam-confirm-overlay">
            <section className="card exam-confirm" role="dialog" aria-modal="true" aria-labelledby="profile-save-confirm-title">
              <h2 id="profile-save-confirm-title">Apakah Data Anda Sudah Benar?</h2>
              <p>Pastikan Seluruh Biodata Yang Anda Ubah Sudah Sesuai. Jika Sudah Benar, Lanjutkan Penyimpanan.</p>
              <div>
                <button className="btn-outline" type="button" onClick={() => setConfirming(false)} disabled={saving}>Periksa Kembali</button>
                <button className="btn-primary" type="button" onClick={() => { setConfirming(false); void saveProfile(); }} disabled={saving}>Ya, Lanjut Simpan</button>
              </div>
            </section>
          </div>
        )}
        <p className="muted profile-note">Nama, NIS, NISN, Dan Kelas Mengikuti Data Resmi Sekolah. Jika Ada Yang Keliru, Hubungi Admin Sekolah.</p>
      </>}
    </div>
  );
}
