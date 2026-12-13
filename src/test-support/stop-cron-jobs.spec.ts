import { CronJob } from 'cron';
import { suppressCronStart } from '../../test/e2e-support/stop-cron-jobs';

describe('suppressCronStart', () => {
  it('задача не стартует, пока подмена активна, и стартует после restore', () => {
    const job = CronJob.from({
      cronTime: '0 0 1 1 *',
      onTick: () => undefined,
    });
    const restore = suppressCronStart();
    job.start();
    expect(job.isActive).toBe(false);
    restore();
    job.start();
    expect(job.isActive).toBe(true);
    void job.stop();
  });
});
