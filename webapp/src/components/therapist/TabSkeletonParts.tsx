// Детали силуэтов вкладок карточки: заголовок раздела и строка текста высотой строки экрана.
import { Skeleton } from '../Skeleton';
import '../../styles/client-tab-skeleton.css';

export const times = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Заголовок раздела «бланка» и подпись справа (`meta` 0 — подписи нет). */
export const TabHead = ({ w, meta = 12 }: { w: number; meta?: number }) => (
  <div className="sks-tab-head"><Skeleton width={w} height={20} />{meta > 0 && <Skeleton width={meta} height={14} />}</div>
);

/** Плашка текста посередине строки высотой `h`. */
export const TextLine = ({ w, h }: { w: number | string; h: number }) => (
  <div className="sks-tab-line" style={{ height: h }}><Skeleton width={w} height={14} /></div>
);
