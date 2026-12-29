import type { Achievement } from '../../api';
import { BottomSheetShell } from '../../components/BottomSheetShell';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { AchievementTile } from './AchievementTile';
import { AchievementsShare } from './AchievementsShare';

interface Props {
  achievements: Achievement[];
  currentStreak: number;
  totalDays: number;
  onSelect: (id: string) => void;
  onClose: () => void;
}

/** Список достижений — на телефоне лист снизу, на компьютере окно шириной листа, «Закрыть» прилипает к низу; значки своих оттенков.
 *  Запись в истории: «Назад» браузера закрывает список; выбор значка — goBack(then): список уступает место детали. */
export function AchievementsDialog({ achievements, currentStreak, totalDays, onSelect, onClose }: Props) {
  const goBack = useHistorySheet(onClose);
  const select = (id: string) => goBack(() => onSelect(id));
  const earned = achievements.filter(a => a.earned).length;
  return (
    <BottomSheetShell label="Достижения" zIndex={300} goBack={goBack}>
      <div className="ds-head-row cpf-dlg-head">
        <h2 className="sk-dialog-title cpf-dlg-title">Достижения</h2>
        <span className="sk-dialog-note cpf-dlg-count">{earned} из {achievements.length}</span>
        <AchievementsShare achievements={achievements} />
      </div>
      <div className="cpf-dlg-grid">
        {achievements.map(a => <AchievementTile key={a.id} achievement={a} currentStreak={currentStreak} totalDays={totalDays} onSelect={select} />)}
      </div>
      <div className="cpf-dlg-foot"><button type="button" className="ds-btn ds-btn--secondary sk-wide" onClick={() => goBack()}>Закрыть</button></div>
    </BottomSheetShell>
  );
}
