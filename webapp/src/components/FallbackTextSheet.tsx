import { BottomSheetShell } from './BottomSheetShell';
import { useHistorySheet } from '../hooks/useHistorySheet';
import { CheckIcon } from '../../../shared/src/share/ShareIcon';

/** Запасная шторка «Поделиться текстом»: своя запись истории, «Назад» закрывает её, а не лист под ней. */
export function FallbackTextSheet({ text, copied, onCopy, onClose }: { text: string; copied: boolean; onCopy: () => void; onClose: () => void }) {
  const goBack = useHistorySheet(onClose);
  return (
    <BottomSheetShell goBack={goBack} zIndex={300} label="Поделиться текстом">
      <h2 className="sk-dialog-title">Поделиться текстом</h2>
      <pre className="sd-pre">{text}</pre>
      <div className="sk-dialog-actions">
        <button type="button" onClick={goBack} className="ds-btn ds-btn--secondary">Закрыть</button>
        <button type="button" onClick={onCopy} className={'ds-btn sd-wide' + (copied ? ' is-ok' : '')}>
          {copied && <CheckIcon size={17} />}
          {copied ? 'Скопировано' : 'Скопировать'}
        </button>
      </div>
    </BottomSheetShell>
  );
}
