import { useState } from 'react';

const LOGO = 'https://raw.githubusercontent.com/amdstudio27/Simpatik-For-Students/supabase-student-login-exams/public/logo-alwasi.png';

export function Logo({ size = 44 }: { size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="logo-fallback" style={{ width: size, height: size }}>SA</span>;
  return <img src={LOGO} alt="Logo SMP Islam Al-Wasi’" width={size} height={size} className="logo" onError={() => setFailed(true)} />;
}
