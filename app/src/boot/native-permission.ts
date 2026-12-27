/** A permission bridge the Android app puts on the page. */
export interface PermissionNative {
  granted(): boolean;
  requestPermission(): void;
}

type Sink = { permission(granted: boolean): void };

const ASK_TIMEOUT_MS = 60_000;

/** Show the system prompt if needed; the answer arrives on `window[sink].permission`. */
export function askNativePermission(
  native: PermissionNative,
  sink: '__haloNotify' | '__haloLan',
): Promise<boolean> {
  if (native.granted()) return Promise.resolve(true);
  return new Promise((resolve) => {
    const finish = (granted: boolean): void => {
      clearTimeout(timer);
      resolve(granted);
    };
    const timer = setTimeout(() => finish(native.granted()), ASK_TIMEOUT_MS);
    (window as unknown as Record<string, Sink>)[sink] = { permission: finish };
    native.requestPermission();
  });
}
