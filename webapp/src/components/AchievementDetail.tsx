// Оверлей достижения: белое окно, знак значка (ACHIEVEMENT_LOOK) крупно,
// заголовок Literata, одна залитая «Поделиться» — share-карточка-картинка (shared/src/share).
// Окно — общий Dialog; поля — обёртка cpf-paper-dlg (client-profile.css). Без вида — окно без знака.
import { useCallback, useState } from 'react';
import { useHistorySheet } from '../hooks/useHistorySheet';
import { ShareCardSheet } from '../share/ShareCardSheet';
import { drawAchievementCard, type AchievementMeta } from '../../../shared/src/share/cards/achievementCard';
import type { AchievementLook } from '../../../shared/src/share/kit/cardLook';
import { achievementShareText } from '../../../shared/src/share/shareTexts';
import { botShortUrl } from '../utils/botConfig';
import { Dialog } from './Dialog';
import { SignHero } from './paper/SignHero';

interface Props { id: string; meta: AchievementMeta; look?: AchievementLook | null; onClose: () => void }

// id — знак и оттенок значка на карточке шаринга (achievementCardLook)
export function AchievementDetail({ id, meta, look, onClose }: Props) {
  const goBack = useHistorySheet(onClose);
  const [showShare, setShowShare] = useState(false);
  const draw = useCallback((canvas: HTMLCanvasElement) => drawAchievementCard(canvas, { ...meta, id }), [meta, id]);
  return (
    <>
      <Dialog label={meta.title} onClose={goBack} closeOnEscape zIndex={400} maxWidth={380} center>
        <div className="cpf-paper-dlg cpf-ach-detail">
          {look && <SignHero sign={look.sign} count={look.n} className="cpf-ach-detail-art" />}
          <h2 className="dialog-title cpf-ach-detail-title">{meta.title}</h2>
          <p className="dialog-text">{meta.desc}</p>
          <button onClick={() => setShowShare(true)} className="ds-btn u-w100">Поделиться</button>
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
