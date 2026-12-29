import { useTr } from '../../utils/addressForm';
import { SceneCabinet } from '../art/SceneCabinet';
import { EmptyScene } from '../paper/EmptyScene';
import { PaperAlert } from '../paper/PaperAlert';

const CabinetArt = () => <SceneCabinet />;

/** «Клиентов пока нет» — на «Сегодня» с кнопкой, на «Клиентах» форма уже под блоком. */
export function CabinetEmpty({ onAdd }: { onAdd?: () => void }) {
  const tr = useTr();
  return (
    <EmptyScene art={CabinetArt} title="Клиентов пока нет" action={onAdd && 'Добавить клиента'} onAction={onAdd}
      text={tr('Добавь первого: карточку для своих записей или приглашение в приложение', 'Добавьте первого: карточку для своих записей или приглашение в приложение')} />
  );
}

/** Сбой списка клиентов: одна формулировка на «Сегодня» и «Клиентах». */
export function ClientsFailed({ onRetry }: { onRetry: () => void }) {
  const tr = useTr();
  return <PaperAlert sign="cluster" onRetry={onRetry} title="Клиенты не загрузились." text={tr('Проверь связь и попробуй ещё раз', 'Проверьте связь и попробуйте ещё раз')} />;
}
