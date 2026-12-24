// Провайдеры ручек /api/booking: вынесены из booking.registry.ts (правило №10).
import { PrismaService } from '../prisma/prisma.service';
import { BookingIcsService } from './booking-ics.service';
import { IntroBookQuota } from './intro-book-throttle';
import { SlotStepService } from './slot-step.service';
import { SlotService } from './slot.service';

export const BOOKING_ENDPOINT_PROVIDERS = [
  SlotService,
  BookingIcsService,
  {
    provide: IntroBookQuota,
    useFactory: (prisma: PrismaService) => new IntroBookQuota(prisma),
    inject: [PrismaService],
  },
  SlotStepService,
];
