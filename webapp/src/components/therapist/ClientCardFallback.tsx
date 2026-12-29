// Карточки нет (clientCardState.ts): силуэт, пока список грузится; иначе исход PaperOutcome —
// не найден как 404, сбой «на нашей стороне».
import { useTr } from '../../utils/addressForm';
import { CardHeadSkeleton } from './CardSkeleton';
import { ClientTabSkeleton } from './ClientTabSkeleton';
import { EmptyScene } from '../paper/EmptyScene';
import { PaperOutcome } from '../paper/PaperOutcome';
import type { ClientCardState } from './clientCardState';
import type { ClientTab } from './clientSheetTypes';
import '../../styles/therapist-card.css';
import { SceneCabinet } from '../art/SceneCabinet';

const ClientsArt = () => <SceneCabinet />;

interface Props {
  state: Exclude<ClientCardState, 'card'>;
  onBack: () => void; onRetry: () => void; tab?: ClientTab;
}

export function ClientCardFallback({ state, onBack, onRetry, tab }: Props) {
  const tr = useTr(); const failed = state === 'failed'; const toList = { label: 'К списку клиентов', onClick: onBack };
  if (state === 'loading') {
    return (
      // Шапка над прокручиваемым телом (therapist-scroll--tabs): силуэт выше окна не режется overflow: hidden.
      <div className="therapist-scroll therapist-scroll--client" aria-hidden data-testid="client-card-skeleton">
        <CardHeadSkeleton tab={tab} />
        <div className="therapist-scroll therapist-scroll--tabs"><ClientTabSkeleton tab={tab} /></div>
      </div>
    );
  }
  if (!failed) {
    return (
      <div className="therapist-scroll therapist-scroll--client tk-missing" role="status">
        <EmptyScene art={ClientsArt} title="Клиент не найден" text="Карточку удалили, или ссылка ведёт не в этот кабинет" action={toList.label} onAction={onBack} />
      </div>
    );
  }
  return (
    <div className="therapist-scroll therapist-scroll--client" role="status">
      <PaperOutcome
        outcome="our_side"
        className="tk-outcome"
        title="Карточка не открылась"
        lead={tr('Не удалось загрузить карточку клиента. Проверь соединение и попробуй ещё раз', 'Не удалось загрузить карточку клиента. Проверьте соединение и попробуйте ещё раз')}
        action={{ label: 'Повторить', onClick: onRetry }}
        link={toList}
      />
    </div>
  );
}
