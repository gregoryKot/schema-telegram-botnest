import { Module } from '@nestjs/common';
import { SearchConsoleService } from './search-console.service';

@Module({ providers: [SearchConsoleService] })
export class SearchConsoleModule {}
