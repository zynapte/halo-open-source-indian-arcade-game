/** Phone features behind Tauri plugins. Each import is lazy, so a browser never loads them. */
const inApp = (): boolean => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** Open a web page in the phone's browser. */
export async function openExternal(url: string): Promise<void> {
  if (!inApp()) {
    window.open(url, '_blank', 'noopener');
    return;
  }
  const { openUrl } = await import('@tauri-apps/plugin-opener');
  await openUrl(url);
}

/** Only the phone apps have a camera scanner. */
export const canScanQr = (): boolean =>
  inApp() &&
  /Android|iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) &&
  navigator.maxTouchPoints > 0;

export type ScanResult = { text: string } | 'denied' | 'cancelled';

/** Read one QR code. The camera shows behind the page, so the caller makes the page see-through meanwhile. */
export async function scanQr(): Promise<ScanResult> {
  const scanner = await import('@tauri-apps/plugin-barcode-scanner');
  let permission = await scanner.checkPermissions();
  if (permission !== 'granted') permission = await scanner.requestPermissions();
  if (permission !== 'granted') return 'denied';
  try {
    const found = await scanner.scan({ windowed: true, formats: [scanner.Format.QRCode] });
    return { text: found.content };
  } catch {
    return 'cancelled';
  }
}

export async function cancelScan(): Promise<void> {
  const { cancel } = await import('@tauri-apps/plugin-barcode-scanner');
  await cancel().catch(() => {});
}
