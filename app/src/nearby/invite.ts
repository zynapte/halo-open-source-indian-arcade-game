import { toast } from '@halo/ui';
import type { AppServices, InviteText } from '@halo/game-sdk';
import { t } from '../i18n';

/** Share an invite through the OS sheet and tell the player how it went. */
export async function shareInvite(
  services: Pick<AppServices, 'shareService'>,
  invite: InviteText,
): Promise<void> {
  const outcome = await services.shareService.shareText(invite);
  if (outcome === 'shared') toast.show(t('p2p.shared'));
  else if (outcome === 'copied') toast.show(t('p2p.copied'));
}

const OCTET = '(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)';
const IPV4 = new RegExp(`^${OCTET}(?:\\.${OCTET}){3}$`);
const LABEL = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;

/** An IPv4 address (192.168.0.12) or a host name (my-phone.local, halo-ab12.local): letters, digits, hyphens, dots. */
export function isHost(host: string): boolean {
  if (IPV4.test(host)) return true;
  return host.length <= 253 && host.split('.').every((label) => LABEL.test(label));
}

/** Split "192.168.0.12:40123" or "my-phone.local:40123" into host and port; null when it is not that shape. */
export function parseAddress(input: string): { host: string; port: number } | null {
  const text = input.trim();
  const colon = text.lastIndexOf(':');
  if (colon < 1) return null;
  const host = text.slice(0, colon);
  const portText = text.slice(colon + 1);
  const port = Number(portText);
  if (!/^\d{1,5}$/.test(portText) || port < 1 || port > 65535 || !isHost(host)) return null;
  return { host: host.toLowerCase(), port };
}
