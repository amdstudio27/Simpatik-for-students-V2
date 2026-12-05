import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, BookOpen, CalendarClock, CheckCircle2, ClipboardCheck, Clock3, ExternalLink, FileText, LoaderCircle, RefreshCw, Save, Send } from 'lucide-react';
import { callFn, errMessage } from '../lib/supabase';
import type { Student } from '../lib/supabase';

type Attempt = { status?: string; skor?: number | null; total?: number | null; percent?: number | null; grading_issue?: string | null; reset_version?: number };
type InternalExam = { id: string; title: string; examType: string; subject: string; classLevel: string; duration: number; startAt: string | null; endAt: string | null; instructions: string; status: string; questionCount: number; attempt: Attempt | null };
type Question = { id: string; order: number; prompt: string; options: unknown[]; type: string; points: number };
type InternalStart = { participantId: string; exam: InternalExam; questions: Question[]; answers: Record<string, number>; startedAt: string; deadlineAt: string };
type GoogleExam = { id: string; title: string; examType: string; subject: string; className: string; classLevel: string; formUrl: string; enableCountdown: boolean; duration: number; startAt: string | null; endAt: string | null; enablePenalty: boolean; penaltyMinutes: number; status: string; control: { blocked: boolean; reset_version: number; started_at: string | null; completed_at: string | null } | null; result: { score: number; total: number; submitted_at: string } | null };
type GoogleLaunch = { participantCode: string; formUrl: string; exam: GoogleExam; startedAt: string; expiresAt: string; resetVersion: number };
type Page = 'home' | 'internal' | 'google' | 'take' | 'form';

function dateLabel(value?: string | null) {
  if (!value) return 'Tidak ditentukan';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
function timeLabel(value: number) {
  const n = Math.max(0, value);
  return [Math.floor(n / 3600), Math.floor(n % 3600 / 60), n % 60].map(x => String(x).padStart(2, '0')).join(':');
}

function inExamTab(startAt: string | null, endAt: string | null, done: boolean, tab: 'berlangsung' | 'mendatang' | 'selesai') {
  const now = Date.now();
  if (done || (endAt && new Date(endAt).getTime() < now)) return tab === 'selesai';
  if (startAt && new Date(startAt).getTime() > now) return tab === 'mendatang';
  return tab === 'berlangsung';
}

function makeGoogleEmbedUrl(value: string, student: Student, code: string) {
  try {
    const url = new URL(value);
    const valid = (url.hostname === 'forms.gle' && url.pathname.length > 1)
      || (['docs.google.com', 'forms.google.com'].includes(url.hostname) && /^\/forms\/(?:d\/e\/[^/]+|d\/[^/]+)\/viewform\/?$/.test(url.pathname));
    if (!valid) return '';
    const find = (marker: string) => Array.from(url.searchParams.keys()).find(key => /^entry\.\d+$/.test(key) && url.searchParams.get(key) === marker);
    const codeKey = find('SIMPATIK_CODE_PREFILL');
    const nisnKey = find('SIMPATIK_NISN_PREFILL');
    const nameKey = find('SIMPATIK_NAME_PREFILL');
    const classKey = find('SIMPATIK_CLASS_PREFILL');
    if (codeKey) url.searchParams.set(codeKey, code);
    if (nisnKey && student.nisn) url.searchParams.set(nisnKey, student.nisn);
    if (nameKey) url.searchParams.set(nameKey, student.name);
    if (classKey) url.searchParams.set(classKey, student.className);
    url.searchParams.set('embedded', 'true');
    return url.toString();
  } catch { return ''; }
}

export default function Ujian({ student, onTitleChange }: { student: Student; onTitleChange?: (title: string) => void }) {
  const [page, setPage] = useState<Page>('home');
  const [statusTab, setStatusTab] = useState<'berlangsung' | 'mendatang' | 'selesai'>('berlangsung');
  const [internalExams, setInternalExams] = useState<InternalExam[]>([]);
  const [googleExams, setGoogleExams] = useState<GoogleExam[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [googleError, setGoogleError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [active, setActive] = useState<InternalStart | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [seconds, setSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savedAt, setSavedAt] = useState('');
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [result, setResult] = useState<{ score: number | null; total: number | null; percent: number | null; gradingIssue?: string | null } | null>(null);
  const [googleLaunch, setGoogleLaunch] = useState<GoogleLaunch | null>(null);
  useEffect(() => { onTitleChange?.(page === 'home' ? 'Ujian' : page === 'internal' ? 'Ujian SIMPATIK' : page === 'google' ? 'Ujian Google Form' : page === 'take' ? 'Kerjakan Ujian' : googleLaunch?.exam.title || 'Ujian'); }, [page, googleLaunch?.exam.title, onTitleChange]);
  const [googleSeconds, setGoogleSeconds] = useState(0);
  const [googleBusy, setGoogleBusy] = useState('');
  const [googleConfirm, setGoogleConfirm] = useState(false);
  const autoSubmit = useRef(false);

  const loadLists = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [a, b] = await Promise.all([
        callFn<{ exams: InternalExam[] }>('student-exam', { action: 'list' }),
        callFn<{ exams: GoogleExam[] }>('google-form-student', { action: 'list' }),
      ]);
      setInternalExams(a.exams || []); setGoogleExams(b.exams || []);
    } catch (e) { setError(errMessage(e, 'Daftar ujian belum dapat dimuat. Periksa koneksi lalu coba kembali.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadLists(); }, [loadLists, refresh]);

  const saveAnswers = useCallback(async (quiet = false) => {
    if (!active || saving || submitting) return;
    setSaving(true);
    try {
      await callFn('student-exam', { action: 'save', examId: active.exam.id, answers });
      setSavedAt(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
      if (!quiet) setError('');
    } catch (e) { if (!quiet) setError(errMessage(e, 'Jawaban belum berhasil disimpan.')); }
    finally { setSaving(false); }
  }, [active, answers, saving, submitting]);

  const submitAnswers = useCallback(async () => {
    if (!active || submitting) return;
    setSubmitting(true); setError('');
    try {
      const data = await callFn<{ score: number | null; total: number | null; percent: number | null; gradingIssue?: string | null }>(
        'student-exam', { action: 'submit', examId: active.exam.id, answers },
      );
      setResult(data); setConfirmSubmit(false); setActive(null); setPage('internal'); setRefresh(v => v + 1);
    } catch (e) { setError(errMessage(e, 'Jawaban belum berhasil dikumpulkan.')); }
    finally { setSubmitting(false); }
  }, [active, answers, submitting]);

  useEffect(() => {
    if (page !== 'take' || !active) return;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((new Date(active.deadlineAt).getTime() - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0 && !autoSubmit.current) { autoSubmit.current = true; void submitAnswers(); }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [page, active, submitAnswers]);

  useEffect(() => {
    if (page !== 'take' || !active) return;
    const timer = window.setInterval(() => { void saveAnswers(true); }, 20000);
    return () => window.clearInterval(timer);
  }, [page, active, saveAnswers]);

  const startInternal = async (exam: InternalExam) => {
    setLoading(true); setError(''); setResult(null);
    try {
      const data = await callFn<InternalStart>('student-exam', { action: 'start', examId: exam.id });
      setActive(data); setAnswers(data.answers || {});
      setSeconds(Math.max(0, Math.ceil((new Date(data.deadlineAt).getTime() - Date.now()) / 1000)));
      setSavedAt(''); autoSubmit.current = false; setPage('take');
    } catch (e) { setError(errMessage(e, 'Ujian belum dapat dimulai.')); await loadLists(); }
    finally { setLoading(false); }
  };

  const startGoogle = async (exam: GoogleExam) => {
    setGoogleBusy(exam.id); setGoogleError('');
    try {
      const data = await callFn<GoogleLaunch>('google-form-student', { action: 'token', examId: exam.id });
      const formUrl = makeGoogleEmbedUrl(data.formUrl, student, data.participantCode);
      if (!formUrl) throw new Error('Tautan Google Form tidak valid. Hubungi guru untuk memeriksanya.');
      setGoogleLaunch({ ...data, formUrl });
      setGoogleSeconds(Math.max(0, Math.ceil((new Date(data.startedAt).getTime() + data.exam.duration * 60000 - Date.now()) / 1000)));
      setPage('form');
    } catch (e) { setGoogleError(errMessage(e, 'Ujian Google Form belum dapat dibuka.')); }
    finally { setGoogleBusy(''); }
  };

  useEffect(() => {
    if (page !== 'form' || !googleLaunch || !googleLaunch.exam.enableCountdown) return;
    const timer = window.setInterval(() => setGoogleSeconds(Math.max(0, Math.ceil((new Date(googleLaunch.startedAt).getTime() + googleLaunch.exam.duration * 60000 - Date.now()) / 1000))), 1000);
    return () => window.clearInterval(timer);
  }, [page, googleLaunch]);

  const copyCode = async () => {
    if (!googleLaunch) return;
    try { await navigator.clipboard.writeText(googleLaunch.participantCode); setGoogleError('Kode peserta berhasil disalin.'); }
    catch { setGoogleError('Kode peserta: ' + googleLaunch.participantCode); }
  };

  if (page === 'take' && active) return (
    <div className="stack">
      <section className="exam-taking-head">
        <button className="exam-back" onClick={() => void saveAnswers().then(() => setPage('internal'))}><ArrowLeft size={18}/> Daftar ujian</button>
        <span className="exam-kicker">SIMPATIK EXAM</span><h2>{active.exam.title}</h2>
        <p>{active.exam.subject || 'Ujian'} · {student.name}</p>
        <div className={'exam-clock ' + (seconds <= 300 ? 'urgent' : '')}><Clock3 size={18}/><b>{timeLabel(seconds)}</b><small>Sisa waktu</small></div>
        <div className="exam-progress"><span style={{ width: (active.questions.length ? Object.keys(answers).length / active.questions.length * 100 : 0) + '%' }}/></div>
        <p className="exam-meta">{Object.keys(answers).length} dari {active.questions.length} soal terjawab · {savedAt ? 'Tersimpan ' + savedAt : 'Belum disimpan'}</p>
      </section>
      {active.exam.instructions && <section className="card"><b>Petunjuk ujian</b><p className="muted">{active.exam.instructions}</p></section>}
      {error && <p className="msg err"><AlertCircle size={18}/>{error}</p>}
      {active.questions.map((q, i) => <section className="card exam-question" key={q.id}>
        <div className="exam-question-meta"><b>Soal {i + 1}</b><span>{q.points} poin</span></div><p className="exam-prompt">{q.prompt}</p>
        {q.options.length ? <div className="exam-options">{q.options.map((item, n) => {
          const label = typeof item === 'string' ? item : String((item as { label?: unknown; text?: unknown }).label ?? (item as { text?: unknown }).text ?? item);
          return <button type="button" key={n} className={'exam-option ' + (answers[q.id] === n ? 'selected' : '')} onClick={() => setAnswers(a => ({ ...a, [q.id]: n }))}><span>{String.fromCharCode(65 + n)}</span>{label}</button>;
        })}</div> : <p className="muted">Pilihan jawaban belum tersedia. Hubungi guru pengampu.</p>}
      </section>)}
      <section className="card exam-submit-card">
        <button className="btn-outline block" onClick={() => void saveAnswers()} disabled={saving || submitting}>{saving ? <LoaderCircle className="spin" size={18}/> : <Save size={18}/>} {saving ? 'Menyimpan…' : 'Simpan jawaban'}</button>
        {!confirmSubmit ? <button className="btn-primary block" onClick={() => setConfirmSubmit(true)} disabled={submitting}><Send size={18}/> Kumpulkan jawaban</button> : <div className="exam-confirm"><b>Kumpulkan jawaban sekarang?</b><p>Setelah dikumpulkan, ujian tidak dapat dibuka kembali kecuali guru meresetnya.</p><div><button className="btn-outline" onClick={() => setConfirmSubmit(false)}>Periksa lagi</button><button className="btn-primary" onClick={() => void submitAnswers()} disabled={submitting}>{submitting ? 'Mengirim…' : 'Ya, kumpulkan'}</button></div></div>}
      </section>
    </div>
  );

  if (page === 'form' && googleLaunch) {
    const ended = googleLaunch.exam.enableCountdown && googleSeconds <= 0;
    return <div className="stack">
      <section className="exam-taking-head"><button className="exam-back" onClick={() => setGoogleConfirm(true)}><ArrowLeft size={18}/> Daftar ujian</button><span className="exam-kicker">SIMPATIK GOOGLE FORM</span><h2>{googleLaunch.exam.title}</h2><p>{googleLaunch.exam.subject || 'Ujian'} · {student.name}</p>
        {googleLaunch.exam.enableCountdown && <div className={'exam-clock ' + (googleSeconds <= 300 ? 'urgent' : '')}><Clock3 size={18}/><b>{timeLabel(googleSeconds)}</b><small>Sisa waktu</small></div>}
      </section>
      <section className="card"><div className="google-code-row"><div><small>Kode peserta SIMPATIK</small><b>{googleLaunch.participantCode}</b></div><button className="btn-outline" onClick={() => void copyCode()}>Salin kode</button></div><p className="muted">Jangan bagikan kode peserta ini kepada orang lain.</p></section>
      {googleError && <p className="msg err"><AlertCircle size={18}/>{googleError}</p>}
      {ended ? <section className="card center-card"><AlertCircle size={28}/><b>Waktu ujian telah habis</b><p className="muted">Hubungi guru jika memerlukan bantuan.</p></section> : <section className="google-frame-wrap"><iframe title={googleLaunch.exam.title} src={googleLaunch.formUrl} className="google-frame" referrerPolicy="strict-origin-when-cross-origin" allow="camera; microphone"/></section>}
      {googleConfirm && <div className="exam-confirm-overlay"><section className="card exam-confirm"><b>Kembali ke daftar ujian?</b><p>Pastikan jawaban sudah dikirim melalui Google Form. SIMPATIK tidak dapat membaca tombol Kirim Google Form secara langsung.</p><div><button className="btn-outline" onClick={() => setGoogleConfirm(false)}>Lanjutkan</button><button className="btn-primary" onClick={() => { setGoogleConfirm(false); setGoogleLaunch(null); setPage('google'); setRefresh(v => v + 1); }}>Kembali</button></div></section></div>}
    </div>;
  }

  return <div className="stack">
    {page !== 'home' && <button className="exam-back" onClick={() => { setPage('home'); setError(''); setGoogleError(''); }}><ArrowLeft size={18}/> Kembali ke pilihan ujian</button>}
    {page === 'home' ? <>
      <section className="exam-intro"><span className="avatar-lg"><ClipboardCheck size={34}/></span><div><h2>Pusat Ujian</h2><p>Pilih jenis ujian yang akan dikerjakan.</p></div></section>
      <button className="exam-type-card" onClick={() => setPage('internal')}><span className="exam-type-icon"><BookOpen size={26}/></span><span><b>Ujian SIMPATIK</b><small>Kerjakan ujian langsung di aplikasi.</small></span><FileText size={22}/></button>
      <button className="exam-type-card" onClick={() => setPage('google')}><span className="exam-type-icon"><ExternalLink size={26}/></span><span><b>Ujian Google Form</b><small>Kerjakan Google Form dari dalam aplikasi.</small></span><FileText size={22}/></button>
      {error && <p className="msg err"><AlertCircle size={18}/>{error}</p>}
    </> : page === 'internal' ? <>
      <section className="exam-list-heading"><div><h2>Ujian SIMPATIK</h2><p>Kelas {student.className}</p></div><button className="round-btn" onClick={() => setRefresh(v => v + 1)} aria-label="Muat ulang"><RefreshCw size={18}/></button></section>
      <div className="exam-status-tabs" role="tablist" aria-label="Status ujian">{(['berlangsung','mendatang','selesai'] as const).map(tab => <button key={tab} role="tab" aria-selected={statusTab===tab} className={statusTab===tab?'active':''} onClick={()=>setStatusTab(tab)}>{tab[0].toUpperCase()+tab.slice(1)}</button>)}</div>
      {result && <section className="card exam-result"><CheckCircle2 size={28}/><b>Ujian berhasil dikumpulkan</b><strong>{result.score ?? '—'} / {result.total ?? '—'}</strong><span>{result.percent == null ? '' : result.percent + '%'}{result.gradingIssue ? ' · Nilai perlu diperiksa guru' : ''}</span></section>}
      {error && <p className="msg err"><AlertCircle size={18}/>{error}</p>}
      {loading ? <section className="card center-card"><LoaderCircle className="spin"/></section> : internalExams.filter(exam => inExamTab(exam.startAt, exam.endAt, exam.attempt?.status === 'selesai', statusTab)).length === 0 ? <section className="card center-card"><ClipboardCheck size={30}/><b>Belum ada ujian aktif</b><p className="muted">Ujian untuk kelas {student.className} akan muncul setelah guru mengaktifkannya.</p></section> : internalExams.filter(exam => inExamTab(exam.startAt, exam.endAt, exam.attempt?.status === 'selesai', statusTab)).map(exam => <article className="card exam-list-card" key={exam.id}>
        <span className="exam-status">Tersedia</span><h3>{exam.title}</h3><p>{exam.subject || 'Mata pelajaran'} · {exam.examType}</p><div className="exam-facts"><span><Clock3 size={16}/>{exam.duration} menit</span><span><ClipboardCheck size={16}/>{exam.questionCount} soal</span><span><CalendarClock size={16}/>{dateLabel(exam.endAt)}</span></div>
        {exam.attempt?.status === 'selesai' ? <div className="exam-done">Selesai · Nilai {exam.attempt.skor ?? 'menunggu'}</div> : exam.attempt?.status === 'diblokir' ? <div className="exam-blocked">Akses ujian dibatasi guru.</div> : <button className="btn-primary block" onClick={() => void startInternal(exam)} disabled={loading || exam.questionCount < 1}>{exam.attempt?.status === 'berlangsung' ? 'Lanjutkan ujian' : 'Mulai ujian'}</button>}
      </article>)}
    </> : <>
      <section className="exam-list-heading"><div><h2>Ujian Google Form</h2><p>Kelas {student.className}</p></div><button className="round-btn" onClick={() => setRefresh(v => v + 1)} aria-label="Muat ulang"><RefreshCw size={18}/></button></section>
      <div className="exam-status-tabs" role="tablist" aria-label="Status ujian">{(['berlangsung','mendatang','selesai'] as const).map(tab => <button key={tab} role="tab" aria-selected={statusTab===tab} className={statusTab===tab?'active':''} onClick={()=>setStatusTab(tab)}>{tab[0].toUpperCase()+tab.slice(1)}</button>)}</div>
      {googleError && <p className="msg err"><AlertCircle size={18}/>{googleError}</p>}
      {loading ? <section className="card center-card"><LoaderCircle className="spin"/></section> : googleExams.filter(exam => inExamTab(exam.startAt, exam.endAt, Boolean(exam.result || exam.control?.completed_at), statusTab)).length === 0 ? <section className="card center-card"><FileText size={30}/><b>Belum ada ujian Google Form aktif</b><p className="muted">Ujian untuk kelas {student.className} akan muncul setelah guru mengaktifkannya.</p></section> : googleExams.filter(exam => inExamTab(exam.startAt, exam.endAt, Boolean(exam.result || exam.control?.completed_at), statusTab)).map(exam => <article className="card exam-list-card" key={exam.id}>
        <span className="exam-status">{exam.result || exam.control?.completed_at ? 'Selesai' : 'Tersedia'}</span><h3>{exam.title}</h3><p>{exam.subject || 'Mata pelajaran'} · {exam.examType}</p><div className="exam-facts"><span><Clock3 size={16}/>{exam.duration} menit</span><span><CalendarClock size={16}/>{dateLabel(exam.endAt)}</span></div>
        {exam.control?.blocked ? <div className="exam-blocked">Akses ujian dibatasi guru.</div> : exam.result ? <div className="exam-done">Nilai {exam.result.score} / {exam.result.total}</div> : exam.control?.completed_at ? <div className="exam-done">Ujian telah ditandai selesai.</div> : <button className="btn-primary block" onClick={() => void startGoogle(exam)} disabled={Boolean(googleBusy)}>{googleBusy === exam.id ? 'Menyiapkan ujian…' : exam.control?.started_at ? 'Lanjutkan ujian' : 'Mulai ujian'}</button>}
      </article>)}
    </>}
  </div>;
}
