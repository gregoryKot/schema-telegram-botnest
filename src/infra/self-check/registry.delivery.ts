import { Probe } from './types';
import { postboxProbe } from './probe-postbox';
import { webPushProbe } from './probe-web-push';
import { zoomProbe } from './probe-zoom';
import { practiceVkProbe } from './probe-practice-vk';

// Живые пробы каналов доставки: почта, уведомления, Zoom, VK практики (вынесены из registry.live.ts, №10).
export function deliveryProbes(): Probe[] {
  return [postboxProbe(), webPushProbe(), zoomProbe(), practiceVkProbe()];
}
