import { useTr } from '../../utils/addressForm';
import { CANVAS_HINT, type GraphActions } from './concept/conceptHeadText';
import { CaseMoreMenu } from './CaseMoreMenu';
import { MMIcon } from '../modeMapIcons';

// Панель шапки схемы случая: одно действие кнопкой («Открыть на холсте», без холста — «Скачать картинкой»), остальное в «⋯».
export function ConceptGraphToolbar({ image, canvas, onFull }: Pick<GraphActions, 'image' | 'canvas'> & { onFull?: () => void }) {
  const tr = useTr();
  const alert = (text: string) => <span role="alert" className="cfs-tools-err">{text}</span>;
  const main = canvas ? { run: canvas.open, busy: canvas.busy, hint: CANVAS_HINT, label: canvas.busy ? 'Переношу на холст…' : 'Открыть на холсте' }
    : { run: image.download, busy: image.busy, hint: undefined, label: image.busy ? 'Готовлю картинку…' : <><MMIcon name="download" size={16} />Скачать картинкой</> };
  const actions = [canvas && { label: 'Скачать картинкой', run: image.download, disabled: image.busy }, onFull && { label: 'На весь экран', run: onFull }].filter((a) => !!a);
  return (
    <div className="cfs-tools">
      <button type="button" className="ds-btn ds-btn--secondary" onClick={main.run} disabled={main.busy} aria-busy={main.busy || undefined} title={main.hint}>{main.label}</button>
      {actions.length > 0 && <CaseMoreMenu actions={actions} />}
      {canvas && image.busy && <span role="status" className="ds-sub">Готовлю картинку…</span>}
      {image.failed && alert(tr('Не удалось сохранить картинку. Попробуй ещё раз.', 'Не удалось сохранить картинку. Попробуйте ещё раз.'))}
      {canvas?.failed && alert(tr('Не получилось перенести на холст. Попробуй ещё раз.', 'Не получилось перенести на холст. Попробуйте ещё раз.'))}
    </div>
  );
}
