interface ToastState {
  message: string;
  id: number;
}

let currentToast: ToastState | null = $state(null);
let timer: ReturnType<typeof setTimeout> | null = null;

export const toast = {
  get current(): ToastState | null {
    return currentToast;
  },
  show(message: string, durationMs = 2500): void {
    if (timer !== null) {
      clearTimeout(timer);
    }
    const id = Date.now();
    currentToast = { message, id };
    timer = setTimeout(() => {
      if (currentToast?.id === id) {
        currentToast = null;
      }
    }, durationMs);
  },
  hide(): void {
    currentToast = null;
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  },
};
