import type { ReactNode } from 'react';
import { useTr } from '../../utils/addressForm';
import { SceneCabinet } from '../art/SceneCabinet';
import { PaperAlert } from '../paper/PaperAlert';
import { glueIf } from '../../../../shared/src/utils/typo';
import '../../styles/cabinet-empty.css';
/** «Клиентов пока нет» — один вид на «Сегодня» и «Клиентах»; children — главное действие. */
export function CabinetEmpty({ children }: { children?: ReactNode }) {
  const tr = useTr();
  return (
    <section className="ce-empty">
      <div className="ce-empty-scene" aria-hidden="true"><SceneCabinet /></div>
      <div className="ce-empty-body">
        <h2 className="ce-empty-title">Клиентов пока нет</h2>
        <p className="ce-empty-text">{glueIf(tr('Добавь первого: карточку для своих записей или приглашение в приложение', 'Добавьте первого: карточку для своих записей или приглашение в приложение'))}</p>
        {children}
      </div>
    </section>
  );
}

/** Сбой списка клиентов: одна формулировка на «Сегодня» и «Клиентах». */
export function ClientsFailed({ onRetry }: { onRetry: () => void }) {
  const tr = useTr();
  return <PaperAlert sign="cluster" onRetry={onRetry} title={tr('Клиенты не загрузились. Проверь связь и попробуй ещё раз.', 'Клиенты не загрузились. Проверьте связь и попробуйте ещё раз.')} />;
}
