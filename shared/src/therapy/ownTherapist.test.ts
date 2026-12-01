import { describe, expect, it } from 'vitest';
import { ownTherapistRelation } from './ownTherapist';
import type { TherapyRelationInfo } from '../apiTypes';

const rel = (
  role: 'client' | 'therapist',
  extra = {},
): TherapyRelationInfo => ({
  role,
  status: 'active',
  partnerName: 'X',
  partnerId: '1',
  code: 'C',
  nextSession: null,
  ...extra,
});

describe('ownTherapistRelation', () => {
  it('клиентская связь — как есть', () => {
    const r = rel('client');
    expect(ownTherapistRelation(r)).toBe(r);
  });
  it('терапевт, сам чей-то клиент — его собственный терапевт', () => {
    const own = rel('client', { partnerName: 'Мой' });
    expect(ownTherapistRelation(rel('therapist', { asClient: own }))).toBe(own);
  });
  it('терапевт без своего терапевта и пустая связь — null', () => {
    expect(ownTherapistRelation(rel('therapist'))).toBeNull();
    expect(ownTherapistRelation(null)).toBeNull();
    expect(ownTherapistRelation(undefined)).toBeNull();
  });
});
