import { describe, expect, it } from 'vitest';
import { isHost, parseAddress } from '../src/nearby/invite';

describe('parseAddress', () => {
  it('accepts an IPv4 address with a port', () => {
    expect(parseAddress('192.168.0.12:40123')).toEqual({ host: '192.168.0.12', port: 40123 });
    expect(parseAddress('  10.0.0.5:7000 ')).toEqual({ host: '10.0.0.5', port: 7000 });
  });

  it('accepts letters and digits: host names and room hosts', () => {
    expect(parseAddress('my-phone.local:40123')).toEqual({ host: 'my-phone.local', port: 40123 });
    expect(parseAddress('Halo-AB12.local:5000')).toEqual({ host: 'halo-ab12.local', port: 5000 });
    expect(parseAddress('host1:8080')).toEqual({ host: 'host1', port: 8080 });
  });

  it('rejects bad shapes', () => {
    expect(parseAddress('')).toBeNull();
    expect(parseAddress('192.168.0.12')).toBeNull();
    expect(parseAddress('192.168.0.12:0')).toBeNull();
    expect(parseAddress('192.168.0.12:70000')).toBeNull();
    expect(parseAddress('192.168.0.12:abc')).toBeNull();
    expect(parseAddress('300.1.1.1:80')).not.toBeNull(); // a host name made of digits is still a name
    expect(parseAddress('-bad.local:80')).toBeNull();
    expect(parseAddress('bad host:80')).toBeNull();
    expect(parseAddress('a..b:80')).toBeNull();
    expect(parseAddress(':80')).toBeNull();
  });
});

describe('isHost', () => {
  it('checks IPv4 octets and name labels', () => {
    expect(isHost('255.255.255.255')).toBe(true);
    expect(isHost('my-phone.local')).toBe(true);
    expect(isHost('under_score.local')).toBe(false);
    expect(isHost('x'.repeat(64))).toBe(false);
  });
});
