import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { api, copyText } from '../api.js';

export default function Settings() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [perQuiz, setPerQuiz] = useState(0);
  const [passPercent, setPassPercent] = useState(90);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const d = await api('/settings');
      setS(d);
      setCode(d.accessCode);
      setPerQuiz(d.questionsPerQuiz);
      setPassPercent(d.passPercent);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (text) => {
    setNotice(text);
    setTimeout(() => setNotice(''), 4000);
  };

  const save = async (body, message) => {
    setBusy(true);
    setError('');
    try {
      await api('/settings', { method: 'PUT', body });
      await load();
      flash(message);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (text, message) => {
    if (await copyText(text)) flash(message);
  };

  if (!s) return error ? <p className="error-text">{error}</p> : <div className="spinner" />;

  const botLink = s.botUsername ? `https://t.me/${s.botUsername}` : '';
  const invite = `Assalomu alaykum! Testlar uchun botimiz: ${s.botUsername ? `@${s.botUsername}` : ''}\nKirish paroli: ${s.accessCode}\n\nBotni ochib, «Start» tugmasini bosing va parolni yuboring.`;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Sozlamalar</h1>
          <p className="muted">Botga kirish paroli va test sozlamalari</p>
        </div>
      </div>
      {notice && <div className="notice">{notice}</div>}
      {error && <p className="error-text">{error}</p>}

      <div className="settings-grid">
        <section className="panel">
          <div className="panel-head">
            <h3>
              <Icon name="key" /> Botga kirish paroli
            </h3>
            <p className="muted small">
              Faqat shu parolni bilgan o'quvchilar botdan foydalana oladi. Parolni o'zgartirsangiz, oldin kirganlar chiqarib
              yuborilmaydi.
            </p>
          </div>
          <div className="code-display">
            <span>{s.accessCode}</span>
            <button className="icon-btn" title="Nusxalash" onClick={() => copy(s.accessCode, 'Parol nusxalandi')}>
              <Icon name="copy" />
            </button>
          </div>
          <div className="form-row">
            <input className="grow mono" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))} maxLength={32} placeholder="Yangi parol" />
            <button className="btn btn-primary" disabled={busy || !code || code === s.accessCode} onClick={() => save({ accessCode: code }, 'Parol saqlandi')}>
              Saqlash
            </button>
            <button className="btn" disabled={busy} onClick={() => save({ regenerateCode: true }, 'Yangi parol yaratildi')}>
              <Icon name="refresh" /> Tasodifiy
            </button>
          </div>
          <p className="muted xs">
            O'quvchi {s.maxAccessAttempts} marta xato kiritsa, {s.accessLockMinutes} daqiqaga bloklanadi.
          </p>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>
              <Icon name="send" /> O'quvchilarga yuboriladigan matn
            </h3>
            <p className="muted small">Nusxalab, guruhingizga yuboring</p>
          </div>
          <pre className="invite">{invite}</pre>
          <div className="form-row">
            <button className="btn btn-primary" onClick={() => copy(invite, 'Matn nusxalandi')}>
              <Icon name="copy" /> Matnni nusxalash
            </button>
            {botLink && (
              <a className="btn" href={botLink} target="_blank" rel="noreferrer">
                Botni ochish
              </a>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>
              <Icon name="list" /> Test sozlamalari
            </h3>
          </div>
          <label className="field">
            Bitta testdagi savollar soni
            <div className="form-row">
              <input type="number" min="0" max="100" value={perQuiz} onChange={(e) => setPerQuiz(e.target.value)} />
              <button className="btn btn-primary" disabled={busy || Number(perQuiz) === s.questionsPerQuiz} onClick={() => save({ questionsPerQuiz: Number(perQuiz) }, 'Saqlandi')}>
                Saqlash
              </button>
            </div>
            <small className="muted">0 — mavzudagi barcha savollar. Masalan 15 yozsangiz, har safar mavzudan tasodifiy 15 ta savol tushadi.</small>
          </label>
          <label className="field">
            Keyingi mavzu ochilishi uchun natija (%)
            <div className="form-row">
              <input type="number" min="1" max="100" value={passPercent} onChange={(e) => setPassPercent(e.target.value)} />
              <button className="btn btn-primary" disabled={busy || Number(passPercent) === s.passPercent} onClick={() => save({ passPercent: Number(passPercent) }, 'Saqlandi')}>
                Saqlash
              </button>
            </div>
            <small className="muted">
              Testdan shuncha yoki undan yuqori foiz olgan o'quvchiga keyingi mavzu avtomatik ochiladi. Kam olganlar qayta
              topshiradi. O'zgartirsangiz, shundan keyingi testlarga qo'llanadi.
            </small>
          </label>
          <div className="info-rows">
            <div>
              <span className="muted">Har bir savol uchun vaqt</span>
              <b>{s.timeLimit} soniya</b>
            </div>
            <div>
              <span className="muted">To'g'ri javob uchun</span>
              <b>+{s.tokensPerCorrect} token</b>
            </div>
            <div>
              <span className="muted">Token qachon beriladi</span>
              <b>{s.tokensOnlyFirstAttempt ? 'Faqat birinchi urinishda' : 'Har safar'}</b>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>
              <Icon name="eye" /> Manzillar
            </h3>
          </div>
          <div className="info-rows">
            <div>
              <span className="muted">Bot</span>
              <b>{botLink ? <a href={botLink} target="_blank" rel="noreferrer">@{s.botUsername}</a> : '—'}</b>
            </div>
            <div>
              <span className="muted">Mini App</span>
              <b>{s.webAppUrl ? <a href={s.webAppUrl} target="_blank" rel="noreferrer">{s.webAppUrl.replace('https://', '')}</a> : '—'}</b>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
