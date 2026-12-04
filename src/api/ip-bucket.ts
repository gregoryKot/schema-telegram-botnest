import { isIP } from 'node:net';

/**
 * IP-бакет: IPv6 сворачивается до /64 (у клиента обычно вся подсеть, ротация
 * адреса внутри неё обходила бы лимит). IPv4-mapped — к IPv4; IPv4 и мусор — как есть.
 */
export function ipBucket(ip: string): string {
  const addr = ip.split('%')[0];
  if (isIP(addr) !== 6) return ip;
  let text = addr;
  const tail = text.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (tail) {
    const [a, b, c, d] = tail[1].split('.').map(Number);
    text =
      text.slice(0, -tail[1].length) +
      `${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head, rest] = text.split('::');
  const left = head ? head.split(':') : [];
  const right = rest === undefined ? [] : rest ? rest.split(':') : [];
  const groups =
    rest === undefined
      ? left
      : [
          ...left,
          ...new Array<string>(8 - left.length - right.length).fill('0'),
          ...right,
        ];
  const nums = groups.map((g) => parseInt(g, 16));
  if (nums.length !== 8 || nums.some(Number.isNaN)) return ip;
  if (nums.slice(0, 6).join() === '0,0,0,0,0,65535')
    return [nums[6] >> 8, nums[6] & 255, nums[7] >> 8, nums[7] & 255].join('.');
  return `${nums
    .slice(0, 4)
    .map((n) => n.toString(16))
    .join(':')}::/64`;
}
