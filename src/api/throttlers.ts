import type { ThrottlerOptions } from '@nestjs/throttler';
import {
  INTRO_BOOK_LIMIT,
  INTRO_BOOK_TTL_MS,
  skipUnlessIntroBook,
} from '../booking/intro-book-throttle';

// `intro` — отдельный суточный лимит бесплатной брони; на остальных ручках skipIf его гасит.
export const THROTTLERS: ThrottlerOptions[] = [
  { name: 'short', ttl: 1000, limit: 10 },
  { name: 'long', ttl: 60000, limit: 200 },
  {
    name: 'intro',
    ttl: INTRO_BOOK_TTL_MS,
    limit: INTRO_BOOK_LIMIT,
    skipIf: skipUnlessIntroBook,
  },
];
