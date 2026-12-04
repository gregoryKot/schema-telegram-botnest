import { useTr } from '../../utils/addressForm';
import { CANVAS_HINT, type GraphActions } from './concept/conceptHeadText';
import { MMIcon } from '../modeMapIcons';

// Панель шапки схемы случая: «Скачать картинкой», «Открыть на холсте» (если canvas передан), у окна — «На весь экран».
export function ConceptGraphToolbar({ image, canvas, onFull }: Pick<GraphActions, 'image' | 'canvas'> & { onFull?: () => void }) {
  const tr = useTr();
  const alert = (text: string) => (
    <span role="alert" className="cfs-tools-err">{text}</span>
  );
  return (
    <div className="cfs-tools">
      <button type="button" className="ds-btn ds-btn--secondary ds-btn--sm" onClick={image.download} disabled={image.busy} aria-busy={image.busy || undefined}>
        {image.busy ? 'Готовлю картинку…' : <><MMIcon name="download" size={16} />Скачать картинкой</>}
      </button>
      {image.failed && alert(tr('Не удалось сохранить картинку. Попробуй ещё раз.', 'Не удалось сохранить картинку. Попробуйте ещё раз.'))}
      {canvas && (
        <>
          <button type="button" className="ds-btn ds-btn--secondary ds-btn--sm" onClick={canvas.open} disabled={canvas.busy} aria-busy={canvas.busy || undefined} title={CANVAS_HINT}>
            {canvas.busy ? 'Переношу на холст…' : 'Открыть на холсте'}
          </button>
          {canvas.failed && alert(tr('Не получилось перенести на холст. Попробуй ещё раз.', 'Не получилось перенести на холст. Попробуйте ещё раз.'))}
        </>
      )}
      {onFull && <button type="button" className="ds-btn ds-btn--secondary ds-btn--sm" onClick={onFull}>На весь экран</button>}
    </div>
  );
}
