import { useMemo } from 'react';
import { phaseDraftsFromTemplate } from '../../../../../../shared/src/therapy/path/pathPlan';
import { buildPathTemplates } from '../../../../../../shared/src/therapy/path/templates';
import { useTr } from '../../../../utils/addressForm';
import { PathCreateSheet } from './PathCreateSheet';
import type { PathState } from './usePath';

/** «Собрать путь» из любой раскладки плана: лист с шаблонами и запись выбранного. */
export function PathCreateFlow({ path, onClose }: { path: PathState; onClose: () => void }) {
  const tr = useTr();
  const templates = useMemo(() => buildPathTemplates(tr), [tr]);
  return (
    <PathCreateSheet
      templates={templates} busy={path.busy} error={path.error}
      onCreate={(d, c) => (c.kind === 'own' ? path.create(d, null, [], c.ownTemplateId) : path.create(d, c.template?.id ?? null, c.template ? phaseDraftsFromTemplate(c.template) : []))}
      onClose={onClose}
    />
  );
}
