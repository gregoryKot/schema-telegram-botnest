import {
  Body,
  Controller,
  Patch,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { SiteContentService } from './site-content.service';
import { AdminThrottle } from '../booking/admin-key.util';
import { AdminKeyGuard } from '../booking/admin-key.guard';
import { HeroPhotoDto } from './site-content-admin.dto';

// Самое длинное законное тело запроса по проекту — именно оно задаёт потолок
// парсера (BODY_LIMIT, src/infra/body-limit.ts). Фронт жмёт фотографию в
// браузере до 200 КБ (webapp/src/pages/admin/PhotoSection.tsx), здесь — запас
// на случай другого кодировщика. Что это число вместе с обёрткой JSON
// по-прежнему пролезает в лимит, проверяет site-content-admin.controller.spec.ts
// (правило №4: два места, обязанные совпадать, держит тест-сверка).
export const MAX_PHOTO_BYTES = 220 * 1024;

// SVG тоже `image/*`, а внутри него может лежать <script>. Ручка за админ-ключом,
// фото уходит в <img src>, где такой скрипт инертен, — это defense-in-depth
// (находка аудита 2026-07-20, L1), не живая дыра. Список разрешённого, не
// запрещённого: фронт жмёт в JPEG, png/webp про запас. `;` в конце обязательна:
// без неё `data:image/pngx;…` прошло бы как совпадение подстроки.
const RASTER_PHOTO_PREFIXES = [
  'data:image/png;',
  'data:image/jpeg;',
  'data:image/webp;',
];

/** Admin endpoints for hero photo, guarded by ADMIN_BOOKING_KEY. */
@AdminThrottle()
@UseGuards(AdminKeyGuard)
@Controller('api/site-content/admin')
export class SiteContentAdminController {
  constructor(private readonly content: SiteContentService) {}

  @Patch('hero-photo')
  async setHeroPhoto(@Body() body: HeroPhotoDto) {
    if (!RASTER_PHOTO_PREFIXES.some((p) => body.dataUri?.startsWith(p)))
      throw new BadRequestException('Expected a PNG, JPEG or WebP data URI');
    if (body.dataUri.length > MAX_PHOTO_BYTES)
      throw new BadRequestException('Photo too large');
    return this.content.setHeroPhoto(body.dataUri);
  }
}
