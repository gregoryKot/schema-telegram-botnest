import { useState } from 'react';
import { GuideReference } from '../../../../sections/guide/GuideReference';
import { ConceptFullscreenSheet } from '../../ConceptFullscreenSheet';
import { GuideClientScope } from '../GuideClientScope';
import { useGuideClient } from '../guideClientContext';
import type { GuideMarkClient } from './useClientGuideMarks';

const NONE: readonly string[] = [];

/**
 * «Справочник» панелью справа (на телефоне — весь экран) с «Назад»: выделение и «Про клиента» сразу идут этому клиенту. С `address` лист
 * раздела открывается сразу («Открыть в справочнике» у отметки). Режимы и схемы клиента берёт из GuideClientScope вкладки «Концептуализация» и помечает «у клиента». Закрытие отдаёт управление карточке: она перечитывает отметки.
 */
export function GuideForClientSheet({ client, address, onClose }: { client: GuideMarkClient; address?: string; onClose: () => void }) {
  const concept = useGuideClient(); // есть, когда лист открыт из вкладки «Концептуализация»
  const [attempt, setAttempt] = useState(0);
  return (
    <ConceptFullscreenSheet title="Справочник" closeLabel="Назад" onClose={onClose} panel>
      <GuideClientScope client={client} modeIds={concept?.modeIds ?? NONE} schemaIds={concept?.schemaIds ?? NONE} concernIds={concept?.concernIds ?? NONE} onAdd={concept?.onAdd}>
        <GuideReference key={attempt} onRetry={() => setAttempt((a) => a + 1)} client={client} openAddress={address} />
      </GuideClientScope>
    </ConceptFullscreenSheet>
  );
}
