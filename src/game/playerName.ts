const LAST_NAME_KEY = 'kc_last_player_name';

export function loadLastPlayerName(): string {
  try {
    return localStorage.getItem(LAST_NAME_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveLastPlayerName(name: string): void {
  const trimmed = (name ?? '').trim();
  try {
    if (trimmed) {
      localStorage.setItem(LAST_NAME_KEY, trimmed);
    } else {
      localStorage.removeItem(LAST_NAME_KEY);
    }
  } catch {
    /* ignore – storage unavailable */
  }
}
