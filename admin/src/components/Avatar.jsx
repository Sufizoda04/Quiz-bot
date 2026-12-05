import { useState } from 'react';
import { initials } from '../api.js';

// O'quvchining Telegram rasmi; rasm bo'lmasa yoki yuklanmasa — ismining bosh harflari
export default function Avatar({ src, name, size = '' }) {
  const [loaded, setLoaded] = useState(null);
  const [failed, setFailed] = useState(null);
  const url = src && size === 'lg' ? `${src}&w=lg` : src;

  return (
    <span className={size ? `avatar ${size}` : 'avatar'}>
      {initials(name)}
      {url && failed !== url && (
        <img
          key={url}
          src={url}
          alt=""
          loading="lazy"
          className={loaded === url ? 'on' : ''}
          onLoad={() => setLoaded(url)}
          onError={() => setFailed(url)}
        />
      )}
    </span>
  );
}
