import { Check } from '../../../art/PaperArtSigns';
import { ClientEmptyState } from '../../ClientEmptyState';
import { PhaseAddItem } from '../path/PhaseAddItem';

/** Новый клиент: ни пути, ни пунктов. */
export function PlanStart({ busy, onBuild, onAdd }: { busy: boolean; onBuild: () => void; onAdd: (text: string) => Promise<boolean> }) {
  return (
    <ClientEmptyState art={Check} title="С чего начать?" text="Путь подскажет, что делать на сессии и когда идти дальше" action="Собрать путь" onAction={onBuild} disabled={busy}>
      <div className="tk-empty-extra ps-start-own"><PhaseAddItem busy={busy} onAdd={onAdd} /></div>
    </ClientEmptyState>
  );
}
