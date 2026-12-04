import { useState } from 'react';
import Icon from './Icon.jsx';
import { api, haptic } from '../api.js';

// Kirish paroli ekrani (ustoz bergan parolsiz ilovadan foydalanib bo'lmaydi)
export default function Gate({ access, name, onJoined }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!code.trim() || busy) return;
    setBusy(true);
    setError('');
    setHint('');
    try {
      await api('/auth/join', { method: 'POST', body: { code } });
      haptic('success');
      onJoined();
    } catch (err) {
      haptic('error');
      setError(err.message);
      if (err.data && err.data.attemptsLeft) setHint(`Yana ${err.data.attemptsLeft} ta urinish qoldi`);
      setShake(true);
      setTimeout(() => setShake(false), 500);
    } finally {
      setBusy(false);
    }
  };

  if (access && access.blocked) {
    return (
      <div className="gate">
        <div className="gate-art blocked">
          <div className="pattern pattern-brand" />
          <div className="gate-icon">
            <Icon name="shield" size={34} strokeWidth={2.2} />
          </div>
        </div>
        <h1>Kirish yopilgan</h1>
        <p className="t2 center">Sizga ilovadan foydalanish vaqtincha yopilgan. Iltimos, ustozingizga murojaat qiling.</p>
      </div>
    );
  }

  return (
    <div className="gate">
      <div className="gate-art">
        <div className="pattern pattern-brand" />
        <div className="gate-icon">
          <Icon name="key" size={34} strokeWidth={2.2} />
        </div>
      </div>
      <h1>Kirish paroli</h1>
      <p className="t2 center">
        Assalomu alaykum{name ? `, ${name}` : ''}! Bu ilova faqat ustoz ruxsat bergan o'quvchilar uchun. Ustozingiz
        bergan parolni kiriting.
      </p>
      <form className={shake ? 'gate-form shake' : 'gate-form'} onSubmit={submit}>
        <input
          className="code-input"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
          placeholder="PAROL"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={32}
        />
        <button className="btn btn-primary btn-lg btn-block" disabled={busy || !code.trim()}>
          {busy ? 'Tekshirilmoqda...' : 'Kirish'}
        </button>
      </form>
      {error && <p className="error-text center">{error}</p>}
      {hint && <p className="muted small center">{hint}</p>}
      <p className="muted xs center gate-foot">Parolni botga oddiy xabar qilib yuborsangiz ham bo'ladi.</p>
    </div>
  );
}
