import { useState } from 'react';
import { Skeleton } from '../../components/Skeleton';

/** Фото, которое сейчас на сайте: пока грузится — силуэт того же размера, не загрузилось — строка текста. */
export function CurrentPhoto({ src }: { src: string }) {
  const [state, setState] = useState<'load' | 'ok' | 'fail'>('load');
  if (state === 'fail') return <p role="alert" className="adm-cap" style={{ margin: 0 }}>Фото не загрузилось.</p>;
  return (
    <div className="adm-photo">
      {state === 'load' && <Skeleton height="100%" radius={0} />}
      <img src={src} alt="Текущее фото" hidden={state === 'load'} onLoad={() => setState('ok')} onError={() => setState('fail')} />
    </div>
  );
}
