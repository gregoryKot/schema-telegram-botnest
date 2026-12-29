// Тест схем, открытый заданием: «Читать карточку схемы» показывает карточку, а не закрывает тест.
import { useState } from 'react';
import { YSQTestSheet } from '../../components/YSQTestSheet';
import { SchemaDetailSheet } from '../../components/SchemaDetailSheet';
import { SCHEMA_DOMAINS } from '../../schemaTherapyData';

export function YsqTaskSheet({ onClose }: { onClose: () => void }) {
  const [schemaId, setSchemaId] = useState<string | null>(null);
  if (schemaId) return <SchemaDetailSheet schemaId={schemaId} onClose={onClose} />;
  return (
    <YSQTestSheet
      autoResume
      // toSchema: тест уходит ради карточки — задание ещё не закрываем.
      onClose={(toSchema) => { if (!toSchema) onClose(); }}
      onViewSchemas={(name) => {
        const found = SCHEMA_DOMAINS.flatMap((d) => d.schemas).find((s) => s.name === name);
        if (found) setSchemaId(found.id);
        else onClose();
      }}
    />
  );
}
