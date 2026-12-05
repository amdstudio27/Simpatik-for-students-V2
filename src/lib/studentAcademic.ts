import { callFn } from './supabase';

export type SubjectRelation = { nama?: string } | { nama?: string }[] | null;
export type AttendanceRow = {
  id: number;
  tanggal: string;
  status: string;
  tahun_ajaran: string | null;
  semester: string | null;
  mapel: SubjectRelation;
};
export type GradeRow = {
  id: number;
  nama_ujian: string;
  skor: number | null;
  created_at: string;
  mapel: SubjectRelation;
};
export type StudentAcademicData = {
  attendance: AttendanceRow[];
  grades: GradeRow[];
  schoolYear: string | null;
  semester: string | null;
};

export async function getStudentAcademic(): Promise<StudentAcademicData> {
  return callFn<StudentAcademicData>('student-academic', { action: 'get' });
}

export function subjectName(value: SubjectRelation) {
  const subject = Array.isArray(value) ? value[0] : value;
  return subject?.nama || 'Mata pelajaran';
}
