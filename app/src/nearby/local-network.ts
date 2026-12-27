import { askNativePermission, type PermissionNative } from '../boot/native-permission';

declare global {
  interface Window {
    HaloLan?: PermissionNative;
  }
}

/** True when this phone lets the app reach others on the same network (everywhere but Android 17 needs no ask). */
export function allowLocalNetwork(): Promise<boolean> {
  const native = typeof window === 'undefined' ? undefined : window.HaloLan;
  return native ? askNativePermission(native, '__haloLan') : Promise.resolve(true);
}
