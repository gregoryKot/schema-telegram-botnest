// @vitest-environment jsdom
// Список справочника, открытого для клиента: метка «у клиента» только у его режимов, схем и запросов.
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { GuideClientScope } from '../../components/therapist/guide/GuideClientScope';
import { GuideReferenceList } from './GuideReferenceList';
import type { ReferenceGroup } from './guideReferenceModel';

const groups: ReferenceGroup[] = [{
  key: 'g', look: { hue: PAPER_HUE.sky },
  items: [{ kind: 'mode', id: 'vulnerable_child', name: 'Уязвимый Ребёнок' }, { kind: 'mode', id: 'punitive_parent', name: 'Карающий Родитель' }, { kind: 'schema', id: 'failure', name: 'Неуспешность' }, { kind: 'concern', id: 'bpd', name: 'Пограничное' }, { kind: 'concern', id: 'anxiety', name: 'Тревога' }],
}];
const client = { id: 7 as never, name: 'Анна' };

describe('метка «у клиента» в списке справочника', () => {
  it('у режимов и схем клиента есть, у остальных нет', () => {
    const { container } = render(
      <GuideClientScope client={client} modeIds={['vulnerable_child']} schemaIds={['failure']} concernIds={['bpd']}>
        <GuideReferenceList groups={groups} layout="tiles" openKey={null} onToggle={() => {}} onOpen={() => {}} />
      </GuideClientScope>,
    );
    const tagged = [...container.querySelectorAll('button')].filter((b) => b.querySelector('.gd-client-tag')).map((b) => b.textContent);
    expect(tagged).toEqual(['Уязвимый Ребёнок' + 'у клиента', 'Неуспешность' + 'у клиента', 'Пограничное' + 'у клиента']);
  });

  it('без клиента меток нет', () => {
    const { container } = render(<GuideReferenceList groups={groups} layout="tiles" openKey={null} onToggle={() => {}} onOpen={() => {}} />);
    expect(container.querySelector('.gd-client-tag')).toBeNull();
  });
});
