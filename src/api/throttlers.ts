import type { ThrottlerOptions } from '@nestjs/throttler';

// Суточный лимит бесплатной брони считает успехи, не запросы — он не троттлер,
// а `IntroBookQuota` в src/booking/intro-book-throttle.ts.
export const THROTTLERS: ThrottlerOptions[] = [
  { name: 'short', ttl: 1000, limit: 10 },
  { name: 'long', ttl: 60000, limit: 200 },
];
