// Ожидание стоп-файла стендом live-stand.ts: падает громко, если база пропала или вышел срок.
import { existsSync } from 'fs';
import type { PrismaService } from '../../src/prisma/prisma.service';

export async function waitForStop(
  prisma: Pick<PrismaService, '$queryRaw'>,
  stopFile: string,
  maxMs: number,
): Promise<void> {
  const deadline = Date.now() + maxMs;
  let tick = 0;
  while (!existsSync(stopFile)) {
    if (Date.now() > deadline)
      throw new Error(
        `стенд: вышел срок ${maxMs} мс без стоп-файла ${stopFile}`,
      );
    if (++tick % 5 === 0) {
      try {
        await prisma.$queryRaw`SELECT 1`;
      } catch (e) {
        console.error('STAND DB DOWN', e);
        throw new Error(
          `стенд: база недоступна (${e instanceof Error ? e.message : String(e)})`,
          { cause: e },
        );
      }
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}
