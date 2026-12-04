import { RowMenu, RowMenuItem } from '../../../RowMenu';

interface Props {
  name: string;
  busy: boolean;
  canUp: boolean;
  canDown: boolean;
  onEdit: () => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}

/** Правка фазы — меню «⋯»: изменить, переставить, удалить; редкие действия не теснят лист. */
export function PathPhaseTools({ name, busy, canUp, canDown, onEdit, onMove, onDelete }: Props) {
  return (
    <RowMenu label={`Действия с фазой «${name}»`} menuLabel="Действия с фазой" busy={busy}>
      {(pick) => (
        <>
          <RowMenuItem onClick={pick(onEdit)}>Изменить фазу</RowMenuItem>
          {canUp && <RowMenuItem onClick={pick(() => onMove(-1))}>Фазу выше</RowMenuItem>}
          {canDown && <RowMenuItem onClick={pick(() => onMove(1))}>Фазу ниже</RowMenuItem>}
          <RowMenuItem onClick={pick(onDelete)}>Удалить фазу</RowMenuItem>
        </>
      )}
    </RowMenu>
  );
}
