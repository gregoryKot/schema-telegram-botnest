import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SiteContentController } from './site-content.controller';
import { SiteContentAdminController } from './site-content-admin.controller';
import { SiteContentService } from './site-content.service';

@Module({
  imports: [AuthModule], // AuthModule — для AdminKeyGuard
  controllers: [SiteContentController, SiteContentAdminController],
  providers: [SiteContentService],
})
export class SiteContentModule {}
