import { useTr } from '../../utils/addressForm';
import { CANVAS_HINT, type GraphActions } from './concept/conceptHeadText';
import { CaseMoreMenu } from './CaseMoreMenu';
import { useIsMobile } from '../useIsMobile';
import { MMIcon } from '../modeMapIcons';

// Панель шапки схемы случая: на компьютере одно действие кнопкой («Открыть на холсте» или «Скачать картинкой»), остальное в «⋯».
export function ConceptGraphToolbar({ image, canvas, onFull }: Pick<GraphActions, 'image' | 'canvas'> & { onFull?: () => void }) {
  const tr = useTr();
  const phone = useIsMobile(); // на телефоне шапка в один ряд: всё в «⋯»
  const alert = (text: string) => <span role="alert" className="cfs-tools-err">{text}</span>;
  const main = canvas ? { run: canvas.open, busy: canvas.busy, hint: CANVAS_HINT, label: canvas.busy ? 'Переношу на холст…' : 'Открыть на холсте' }
    : { run: image.download, busy: image.busy, hint: undefined, label: image.busy ? 'Готовлю картинку…' : <><MMIcon name="download" size={16} />Скачать картинкой</> };
  const actions = [phone && { label: canvas ? 'Открыть на холсте' : 'Скачать картинкой', run: main.run, disabled: main.busy }, canvas && { label: 'Скачать картинкой', run: image.download, disabled: image.busy }, onFull && { label: 'На весь экран', run: onFull }].filter((a) => !!a);
  return (
    <div className="cfs-tools">
      {phone ? main.busy && <span role="status" className="ds-sub">{main.label}</span>
        : <button type="button" className="ds-btn ds-btn--secondary" onClick={main.run} disabled={main.busy} aria-busy={main.busy || undefined} title={main.hint}>{main.label}</button>}
      {actions.length > 0 && <CaseMoreMenu actions={actions} />}
      {canvas && image.busy && <span role="status" className="ds-sub">Готовлю картинку…</span>}
      {image.failed && alert(tr('Не удалось сохранить картинку. Попробуй ещё раз.', 'Не удалось сохранить картинку. Попробуйте ещё раз.'))}
      {canvas?.failed && alert(tr('Не получилось перенести на холст. Попробуй ещё раз.', 'Не получилось перенести на холст. Попробуйте ещё раз.'))}
    </div>
  );
}
