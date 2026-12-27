let currentTheme = $state<'dark' | 'light'>('dark');

export const themeState = {
  get current(): 'dark' | 'light' {
    return currentTheme;
  },
  get isLight(): boolean {
    return currentTheme === 'light';
  },
  set(val: 'dark' | 'light'): void {
    currentTheme = val;
  },
};
