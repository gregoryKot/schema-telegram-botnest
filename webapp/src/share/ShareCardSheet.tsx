// Шит шаринга карточки: превью + «Поделиться» + «Скопировать текст»; логика — shared/useShareCard (№3).
// Превью — лист бумаги без рамки, по высоте вписан над кнопками (share-sheet.css).
import { useRef } from 'react';
import { useHistorySheet } from '../hooks/useHistorySheet';
import { TherapyLine } from '../components/therapy/TherapyLine';
import { useTherapyBridgeTexts } from '../components/therapy/useTherapyBridgeTexts';
import { BottomSheetShell } from '../components/BottomSheetShell';
import { CheckIcon } from '../../../shared/src/share/ShareIcon';
import { useShareCard } from '../../../shared/src/share/useShareCard';
import type { ShareCardKind } from '../../../shared/src/share/analytics';
import { api } from '../api';
import '../styles/sheet-diary.css';

interface Props {
  title: string;
  draw: (canvas: HTMLCanvasElement) => void;
  shareText: string;
  fallbackText?: string;
  filename: string;
  /** Тип карточки для аналитики share_card (правило №8) */
  eventKind: ShareCardKind;
  onClose: () => void;
  zIndex?: number;
  /** Заход на терапию после «Поделиться» (В10 аудита 2026-08) */
  therapyNote?: boolean;
}

export function ShareCardSheet({
  title,
  draw,
  shareText,
  fallbackText,
  filename,
  eventKind,
  onClose,
  zIndex = 300,
  therapyNote,
}: Props) {
  const goBack = useHistorySheet(onClose);
  const bridge = useTherapyBridgeTexts();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const s = useShareCard(canvasRef, {
    draw,
    shareText,
    fallbackText,
    filename,
    eventKind,
    track: api.trackEvent,
  });

  return (
    <BottomSheetShell goBack={goBack} zIndex={zIndex} label={title}>
        <h2 className="sk-dialog-title sd-share-title">{title}</h2>
        <div className="sk-dialog-note sd-share-sub">Картинка уйдёт вместе со ссылкой</div>

        <div className="sd-canvas">
          <canvas ref={canvasRef} className="sd-canvas-el" />
        </div>

        {s.showText && <p className="sk-dialog-note" role="status">Картинка отсюда не отправляется. Вместо неё можно отправить текст:</p>}
        {s.showText && <pre className="sd-pre">{s.text}</pre>}

        <div className="sk-dialog-actions">
          <button
            type="button"
            onClick={() => void s.copy()}
            className={'ds-btn ds-btn--secondary sd-wide' + (s.copied ? ' is-ok' : s.failed ? ' is-err' : '')}
          >
            {s.copied && <CheckIcon size={17} />}
            {s.copied ? 'Текст скопирован' : s.failed ? 'Не получилось' : 'Скопировать текст'}
          </button>
          <button type="button" onClick={() => void s.share()} disabled={s.sharing} className="ds-btn sd-wide">
            {s.saved && <CheckIcon size={17} />}
            {s.shareLabel}
          </button>
        </div>
        <button type="button" className="ds-btn ds-btn--secondary sk-wide" onClick={goBack}>Закрыть</button>
        {therapyNote && <TherapyLine place="share" text={bridge.lineHome} />}
    </BottomSheetShell>
  );
}
