// Удаление своей практики в листе плана: какие уходят прямо сейчас и сбой —
// экран обязан сказать о нём, иначе «Удалить» молча возвращается на место.
import { useState } from 'react';

export function usePracticeRemoval(
  deletePractice: (id: number) => Promise<unknown>,
  onDeleted: (id: number) => void,
) {
  const [deletingIds, setDeletingIds] = useState<Set<number>>(new Set());
  const [deleteFailed, setDeleteFailed] = useState(false);

  function handleDeletePractice(id: number) {
    if (deletingIds.has(id)) return;
    setDeleteFailed(false);
    setDeletingIds((prev) => new Set([...prev, id]));
    deletePractice(id)
      .then(() => onDeleted(id))
      .catch(() => {
        setDeleteFailed(true);
        setDeletingIds((prev) => {
          const s = new Set(prev);
          s.delete(id);
          return s;
        });
      });
  }

  return { deletingIds, deleteFailed, handleDeletePractice };
}
