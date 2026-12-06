import { Probe } from './types';
import { postboxProbe } from './probe-postbox';
import { webPushProbe } from './probe-web-push';
import { zoomProbe } from './probe-zoom';
import { vkChannelProbe } from './probe-vk-channel';

/** Живые пробы доставки: почта, уведомления, Zoom, ключ VK канала ЗВ (вынесены из registry.live.ts, №10). */
export function deliveryProbes(): Probe[] {
  return [postboxProbe(), webPushProbe(), zoomProbe(), vkChannelProbe()];
}
