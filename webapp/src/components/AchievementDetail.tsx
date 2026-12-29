// Оверлей достижения: белое окно, знак значка (ACHIEVEMENT_LOOK) по центру на плашке окна, заголовок, пара «Закрыть» и залитая
// «Поделиться» (share-карточка, shared/src/share), как у праздника серии. Без вида — окно без знака.
import { useCallback, useState } from 'react';
import { useHistorySheet } from '../hooks/useHistorySheet';
import { ShareCardSheet } from '../share/ShareCardSheet';
import { drawAchievementCard, type AchievementMeta } from '../../../shared/src/share/cards/achievementCard';
import type { AchievementLook } from '../../../shared/src/share/kit/cardLook';
import { achievementShareText } from '../../../shared/src/share/shareTexts';
import { botShortUrl } from '../utils/botConfig';
import { Dialog } from './Dialog';
import { SignArt } from './art/SignArt';

interface Props { id: string; meta: AchievementMeta; look?: AchievementLook | null; onClose: () => void }

// id — знак и оттенок значка на карточке шаринга (achievementCardLook)
export function AchievementDetail({ id, meta, look, onClose }: Props) {
  const goBack = useHistorySheet(onClose);
  const [showShare, setShowShare] = useState(false);
  const draw = useCallback((canvas: HTMLCanvasElement) => drawAchievementCard(canvas, { ...meta, id }), [meta, id]);
  return (
    <>
      <Dialog label={meta.title} onClose={goBack} closeOnEscape zIndex={400} center>
        {look && <span className="sign-plate sign-plate--window is-center" aria-hidden="true"><SignArt sign={look.sign} count={look.n} size="row" plate="none" /></span>}
        <h2 className="sk-dialog-title">{meta.title}</h2>
        <p className="sk-dialog-text">{meta.desc}</p>
        <div className="sk-dialog-actions">
          <button type="button" className="ds-btn ds-btn--secondary" onClick={goBack}>Закрыть</button>
          <button type="button" className="ds-btn" onClick={() => setShowShare(true)}>Поделиться</button>
        </div>
      </Dialog>
      {showShare && (
        <ShareCardSheet
          title="Достижение"
          draw={draw}
          shareText={achievementShareText(meta.title, botShortUrl)}
          filename="achievement.png"
          eventKind="achievement"
          onClose={() => setShowShare(false)}
          zIndex={450}
        />
      )}
    </>
  );
}
