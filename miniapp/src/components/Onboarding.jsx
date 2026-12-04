import { useState } from 'react';
import Icon from './Icon.jsx';
import { haptic } from '../api.js';

export default function Onboarding({ settings, onDone }) {
  const slides = [
    {
      icon: 'book',
      tone: 'brand',
      title: 'Bilimingizni sinang',
      text: `Kitob mazmuni bo'yicha bilimingizni sinab ko'ring! Har bir savolga atigi ${settings.timeLimit} soniya.`,
    },
    {
      icon: 'star',
      tone: 'gold',
      title: `+${settings.tokensPerCorrect} token`,
      text: `Har bir to'g'ri javob uchun +${settings.tokensPerCorrect} token olasiz! Vaqt tugasa savol avtomatik "Pass" bo'ladi.`,
    },
    {
      icon: 'trophy',
      tone: 'brand',
      title: 'Umumiy reyting',
      text: "Umumiy reytingda kim oldinda ekanini ko'ring va natijalaringizni kuzating.",
    },
  ];
  const [i, setI] = useState(0);
  const last = i === slides.length - 1;
  const s = slides[i];

  const next = () => {
    haptic('light');
    if (last) onDone();
    else setI(i + 1);
  };

  return (
    <div className="onboarding">
      <button className="skip" onClick={onDone}>
        O'tkazib yuborish
      </button>
      <div className="slide" key={i}>
        <div className={`slide-art ${s.tone}`}>
          <div className="pattern" />
          <Icon name={s.icon} size={64} strokeWidth={1.8} />
        </div>
        <h1>{s.title}</h1>
        <p>{s.text}</p>
      </div>
      <div className="dots">
        {slides.map((_, k) => (
          <span key={k} className={k === i ? 'dot active' : 'dot'} onClick={() => setI(k)} />
        ))}
      </div>
      <button className="btn btn-primary btn-lg btn-block" onClick={next}>
        {last ? 'Boshlash' : 'Keyingisi'}
      </button>
    </div>
  );
}
