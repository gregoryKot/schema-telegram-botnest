// Вид «карточка клиента», когда карточки нет (clientCardState.ts): силуэт (CardSkeleton — тот же, что у оболочки),
// пока список грузится; иначе — исход на бумаге (PaperOutcome, APP_2026-11.md «Исходы служебных страниц»): не найден —
// как 404, `Cup` на соломе; сбой — «на нашей стороне», `Breath` на персике; у верха колонки (tk-outcome).
import { useTr } from '../../utils/addressForm';
import { CardHeadSkeleton } from './CardSkeleton'; import { ClientTabSkeleton } from './ClientTabSkeleton';
import { PaperOutcome } from '../paper/PaperOutcome';
import type { ClientCardState } from './clientCardState';
import '../../styles/therapist-card.css';

interface Props {
  state: Exclude<ClientCardState, 'card'>;
  onBack: () => void; onRetry: () => void; tab?: string;
}

export function ClientCardFallback({ state, onBack, onRetry, tab }: Props) {
  const tr = useTr(); const failed = state === 'failed'; const toList = { label: 'К списку клиентов', onClick: onBack };
  if (state === 'loading') {
    return (
      // Шапка над прокручиваемым телом (therapist-scroll--tabs): силуэт выше окна не режется overflow: hidden.
      <div className="therapist-scroll therapist-scroll--client" aria-hidden data-testid="client-card-skeleton">
        <CardHeadSkeleton />
        <div className="therapist-scroll therapist-scroll--tabs"><ClientTabSkeleton tab={tab} /></div>
      </div>
    );
  }
  return (
    <div className="therapist-scroll therapist-scroll--client" role="status">
      <PaperOutcome
        outcome={failed ? 'our_side' : 'wait'}
        className="tk-outcome"
        title={failed ? 'Карточка не открылась' : 'Клиент не найден'}
        lead={failed
          ? tr('Не удалось загрузить карточку клиента. Проверь соединение и попробуй ещё раз', 'Не удалось загрузить карточку клиента. Проверьте соединение и попробуйте ещё раз')
          : 'Карточку удалили, или ссылка ведёт не в этот кабинет.'}
        action={failed ? { label: 'Повторить', onClick: onRetry } : toList}
        link={failed ? toList : undefined}
      />
    </div>
  );
}
