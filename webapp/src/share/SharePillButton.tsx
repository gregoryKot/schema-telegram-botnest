// Компактная кнопка «Поделиться» (иконка). Один примитив на кнопки шаринга
// (правило «одна механика — один компонент»): heatmapShare, AchievementsShare;
// тихая ссылка со словом — ShareLink рядом.
import { ShareIcon } from '../../../shared/src/share/ShareIcon';
import '../styles/share-pill.css';

export function SharePillButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button className="ds-btn ds-btn--icon share-pill" onClick={onClick} aria-label={label}>
      <ShareIcon />
    </button>
  );
}
