import { makeTable, withDefaults } from './fake-prisma-engine';
import { makePathTables } from './fake-path-tables';
import { withUpdatedAt } from './fake-updated-at';

/** Записи терапевта о клиенте: заметки, план и путь, концептуализации, карты, отметки. */
export function makeCaseworkTables() {
  return {
    therapistNote: withDefaults(makeTable(), { planItemIds: [] }), // @default([])
    ...makePathTables(),
    clientConceptualization: withUpdatedAt(makeTable()),
    fullConcept: withUpdatedAt(makeTable()),
    modeMap: makeTable(),
    guideMark: withUpdatedAt(makeTable()),
    therapistCustomMode: makeTable(),
  };
}
