import { Module } from '@nestjs/common';
import { ArticlesController } from './articles.controller';
import { ArticlesAdminController } from './articles-admin.controller';
import { ArticlesService } from './articles.service';
import { IndexNowModule } from '../indexnow/indexnow.module';
import { PracticeVkAnnounceService } from './practice-vk-announce';

@Module({
  imports: [IndexNowModule],
  controllers: [ArticlesController, ArticlesAdminController],
  providers: [ArticlesService, PracticeVkAnnounceService],
  exports: [ArticlesService],
})
export class ArticlesModule {}
