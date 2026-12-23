import { Module } from '@nestjs/common';
import { ArticlesController } from './articles.controller';
import { ArticlesAdminController } from './articles-admin.controller';
import { ArticlesService } from './articles.service';
import { IndexNowModule } from '../indexnow/indexnow.module';
import { AuthModule } from '../auth/auth.module';
import { PracticeVkAnnounceService } from './practice-vk-announce';

@Module({
  imports: [IndexNowModule, AuthModule], // AuthModule — для AdminKeyGuard
  controllers: [ArticlesController, ArticlesAdminController],
  providers: [ArticlesService, PracticeVkAnnounceService],
  exports: [ArticlesService],
})
export class ArticlesModule {}
