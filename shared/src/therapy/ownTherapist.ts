import type { TherapyRelationInfo } from '../apiTypes';

/**
 * Связь пользователя как КЛИЕНТА («Мой терапевт»). Терапевт, который сам чей-то
 * клиент, получает role 'therapist' про своих клиентов, а своего терапевта — в
 * `asClient` (Т2): экраны «Мой терапевт» берут её отсюда, а не из role.
 */
export function ownTherapistRelation(
  rel: TherapyRelationInfo | null | undefined,
): TherapyRelationInfo | null {
  if (!rel) return null;
  return rel.role === 'client' ? rel : (rel.asClient ?? null);
}
