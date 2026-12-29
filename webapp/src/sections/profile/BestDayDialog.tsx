import { Dialog } from '../../components/Dialog';
import { glue } from '../../../../shared/src/utils/typo';
import { useTr } from '../../utils/addressForm';
import { useHistorySheet } from '../../hooks/useHistorySheet';

/** Пояснение к «лучшему дню» на карточке паттернов потребностей. */
export function BestDayDialog({ onClose }: { onClose: () => void }) {
  const tr = useTr();
  const goBack = useHistorySheet(onClose); // «Назад» браузера закрывает пояснение, а не уводит с профиля
  return (
    <Dialog label="Лучший день" closeOnEscape onClose={goBack}>
      <h2 className="sk-dialog-title">Лучший день</h2>
      <p className="sk-dialog-text cpf-dlg-p">{glue(tr('День недели, в который твои оценки в среднем выше всего.', 'День недели, в который ваши оценки в среднем выше всего.'))}</p>
      <p className="sk-dialog-text">Становится точнее с каждой неделей.</p>
      <button type="button" className="ds-btn ds-btn--secondary sk-wide" onClick={goBack}>Закрыть</button>
    </Dialog>
  );
}
