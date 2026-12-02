import { Probe } from './types';
import { ciRunsProbe } from './probe-ci-runs';
import { releaseLagProbe } from './probe-release-lag';

/** Пробы по публичному REST GitHub (без токена, лимит 60 запросов/ч на IP). */
export function githubProbes(): Probe[] {
  return [ciRunsProbe(), releaseLagProbe()];
}
