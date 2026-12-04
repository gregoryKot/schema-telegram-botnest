import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const KEY_HERO_PHOTO = 'heroPhoto';

/** Site-wide content editable from the admin panel (hero photo). */
@Injectable()
export class SiteContentService {
  constructor(private readonly prisma: PrismaService) {}

  private async get(key: string): Promise<string | null> {
    const row = await this.prisma.bookingSetting.findUnique({ where: { key } });
    return row?.value ?? null;
  }

  private async set(key: string, value: string): Promise<void> {
    await this.prisma.bookingSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
  }

  async getPublicContent() {
    return { heroPhoto: await this.get(KEY_HERO_PHOTO) };
  }

  async setHeroPhoto(dataUri: string) {
    await this.set(KEY_HERO_PHOTO, dataUri);
    return { ok: true };
  }
}
