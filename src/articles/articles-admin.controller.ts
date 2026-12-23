import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ArticlesService } from './articles.service';
import { AdminThrottle } from '../booking/admin-key.util';
import { AdminKeyGuard } from '../booking/admin-key.guard';
import { ArticleDto, UpdateArticleDto } from './article.dto';

/**
 * Admin article endpoints, guarded by the same ADMIN_BOOKING_KEY used by the
 * booking admin panel (one key for the whole admin panel, x-admin-key header).
 */
@AdminThrottle()
@UseGuards(AdminKeyGuard)
@Controller('api/articles/admin')
export class ArticlesAdminController {
  constructor(private readonly articles: ArticlesService) {}

  @Get('list')
  async list() {
    return this.articles.adminList();
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  async create(@Body() dto: ArticleDto) {
    return this.articles.create(dto);
  }

  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateArticleDto,
  ) {
    return this.articles.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.articles.remove(id);
  }
}
