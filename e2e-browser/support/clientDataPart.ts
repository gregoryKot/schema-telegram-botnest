// Часть данных клиента (clientData.ts): ответы, чем их заводит сверка и что сравнивается по типу.
import type { StubApiHandle } from './stubApi';

export interface DataPart {
  fixtures: Record<string, unknown>;
  seed: Record<string, { path: string; body: object }[]>;
  volatile: Record<string, Record<string, string>>;
}

/** Положить в стаб ответы части по ключам. */
export const useKeys = (api: StubApiHandle, part: DataPart, keys: string[]) =>
  keys.forEach((k) => api.overrides.set(k, part.fixtures[k]));

/** Ответы всех частей одной картой. */
export const allFixtures = (parts: DataPart[]): Record<string, unknown> =>
  Object.assign({}, ...parts.map((p) => p.fixtures)) as Record<string, unknown>;

/** Сравниваемые по типу поля всех частей одной картой. */
export const allVolatile = (
  parts: DataPart[],
): Record<string, Record<string, string>> =>
  Object.assign({}, ...parts.map((p) => p.volatile)) as Record<
    string,
    Record<string, string>
  >;
