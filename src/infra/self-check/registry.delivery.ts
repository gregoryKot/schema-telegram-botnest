import { Probe } from './types';
import { postboxProbe } from './probe-postbox';
import { webPushProbe } from './probe-web-push';
import { zoomProbe } from './probe-zoom';
import { PRACTICE_VK, vkChannelProbe } from './probe-vk-channel';

/** Живые пробы доставки: почта, уведомления, Zoom, ключи VK канала ЗВ и практики (вынесены из registry.live.ts, №10). */
export function deliveryProbes(): Probe[] {
  return [
    postboxProbe(),
    webPushProbe(),
    zoomProbe(),
    vkChannelProbe(),
    vkChannelProbe(process.env, undefined, PRACTICE_VK),
  ];
}
