import { BookingController } from './booking.controller';
import { BookingAdminController } from './booking-admin.controller';
import { BookingCalendarAdminController } from './booking-calendar-admin.controller';
import { BookingSlotStepController } from './booking-slot-step.controller';
import { PaymentController } from './payment.controller';
import { ClientBookingController } from './client-booking.controller';
import { ClientBookingService } from './client-booking.service';
import { BookingService } from './booking.service';
import { BookingNotifyService } from './booking-notify.service';
import { BookingConfirmRetryService } from './booking-confirm-retry.service';
import { BookingCalendarReconcileService } from './booking-calendar-reconcile.service';
import { BookingRetentionService } from './booking-retention.service';
import { DonationRetentionService } from '../donation/donation-retention.service';
import { BOOKING_ENDPOINT_PROVIDERS } from './booking-endpoint.providers';
import { AvailabilityService } from './availability.service';
import { SlotOverrideService } from './slot-override.service';
import { AdminCalendarService } from './admin-calendar.service';
import { CALENDAR_PROVIDERS } from './calendar.providers';
import { MEETING_PROVIDERS } from './meeting.providers';
import { RobokassaService } from './robokassa.service';
import { PricingService } from './pricing.service';
import { DonationController } from '../donation/donation.controller';
import { DonationService } from '../donation/donation.service';
import { SubscriptionController } from '../subscription/subscription.controller';
import { SubscriptionMineController } from '../subscription/subscription-mine.controller';
import { SUBSCRIPTION_PARTS } from '../subscription/subscription.parts';
// Реестр controllers/providers BookingModule (вынесен из booking.module.ts, правило №10).
export const BOOKING_CONTROLLERS = [
  BookingController,
  BookingAdminController,
  BookingCalendarAdminController,
  BookingSlotStepController,
  PaymentController,
  ClientBookingController,
  DonationController,
  SubscriptionController,
  SubscriptionMineController,
];
export const BOOKING_PROVIDERS = [
  BookingService,
  ClientBookingService,
  BookingNotifyService,
  BookingConfirmRetryService,
  BookingCalendarReconcileService,
  BookingRetentionService,
  ...BOOKING_ENDPOINT_PROVIDERS,
  AvailabilityService,
  SlotOverrideService,
  AdminCalendarService,
  ...CALENDAR_PROVIDERS,
  ...MEETING_PROVIDERS,
  RobokassaService,
  PricingService,
  DonationService,
  DonationRetentionService,
  ...SUBSCRIPTION_PARTS.providers,
];
