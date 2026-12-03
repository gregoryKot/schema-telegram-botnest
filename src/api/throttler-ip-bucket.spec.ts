import { ipBucket } from './ip-bucket';
import { resolveTracker } from './throttler-identity';

describe('ipBucket', () => {
  it('две адреса одной /64 — один бакет, включая сжатую запись и зону', () => {
    const a = ipBucket('2001:db8:1:2:aaaa:bbbb:cccc:dddd');
    expect(ipBucket('2001:0db8:0001:0002::1')).toBe(a);
    expect(ipBucket('2001:DB8:1:2::ffff%eth0')).toBe(a);
  });

  it('разные /64 — разные бакеты', () => {
    expect(ipBucket('2001:db8:1:2::1')).not.toBe(ipBucket('2001:db8:1:3::1'));
    expect(ipBucket('2001:db8::1')).not.toBe(ipBucket('2001:db9::1'));
  });

  it('сжатие в первых хекстетах и IPv4-хвост разбираются', () => {
    expect(ipBucket('::1')).toBe('0:0:0:0::/64');
    expect(ipBucket('64:ff9b::1.2.3.4')).toBe('64:ff9b:0:0::/64');
  });

  it('IPv4-mapped и IPv4 — один бакет, регистр и hex-запись не важны', () => {
    expect(ipBucket('1.2.3.4')).toBe('1.2.3.4');
    expect(ipBucket('::ffff:1.2.3.4')).toBe('1.2.3.4');
    expect(ipBucket('::FFFF:1.2.3.4')).toBe('1.2.3.4');
    expect(ipBucket('::ffff:102:304')).toBe('1.2.3.4');
  });

  it('обычный IPv6 с похожим хвостом к IPv4 не сворачивается', () => {
    expect(ipBucket('2001:db8::ffff:1.2.3.4')).toBe('2001:db8:0:0::/64');
  });

  it('мусор не бросает и возвращается как есть', () => {
    for (const junk of ['', 'abc', 'zz::1', ':::', '1:2:3'])
      expect(ipBucket(junk)).toBe(junk);
  });

  it('resolveTracker кладёт в бакет /64, а без адреса — unknown', () => {
    const s = {};
    expect(resolveTracker({ ip: '2001:db8:1:2::5' }, s)).toBe(
      resolveTracker({ ip: '2001:db8:1:2::9' }, s),
    );
    expect(resolveTracker({}, s)).toBe('unknown');
  });
});
