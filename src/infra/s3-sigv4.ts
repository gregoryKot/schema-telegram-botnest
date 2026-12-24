// Подпись запросов AWS Signature Version 4 — ею подписывается каждый запрос
// к S3-совместимому хранилищу бэкапов (Yandex Object Storage). Своя реализация, а не
// SDK: пробе самопроверки нужен один GET со списком файлов, а тянуть ради
// него @aws-sdk/client-s3 (десятки пакетов) незачем.
//
// Здесь только типизированный вход. Сам алгоритм живёт в deploy/s3-sign.cjs —
// чистом Node без сборки: его же как CLI зовёт scripts/s3-api.sh, так что
// приложение и скрипты бэкапа подписывают одним кодом (правило №3). В
// dist/ каталог deploy/ не попадает, поэтому путь — от корня приложения:
// Dockerfile копирует /app/deploy целиком.
//
// Сверка: тест-векторы AWS, пример из документации S3 и подпись botocore для
// курсора с `+` — s3-sigv4.spec.ts; поддельный S3 спеков
// (src/test-support/fake-s3.ts) пересчитывает подпись по тому, что реально
// пришло от curl.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type * as S3Sign from '../../deploy/s3-sign.cjs';
import { repoRoot } from '../utils/repo-root';

const signer = createRequire(__filename)(
  join(repoRoot(), 'deploy', 's3-sign.cjs'),
) as typeof S3Sign;

export const { sha256Hex, signRequest, uriEncode } = signer;
export type { SigV4Credentials } from '../../deploy/s3-sign.cjs';
