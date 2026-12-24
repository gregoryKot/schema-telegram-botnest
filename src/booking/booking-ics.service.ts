import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { buildBookingIcsText } from './booking-ics';

@Injectable()
export class BookingIcsService {
  constructor(private readonly prisma: PrismaService) {}

  build(token: string, siteUrl: string) {
    return buildBookingIcsText(this.prisma, token, siteUrl);
  }
}
