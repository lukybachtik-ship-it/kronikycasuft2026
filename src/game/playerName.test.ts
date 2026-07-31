import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { loadLastPlayerName, saveLastPlayerName } from './playerName';

describe('playerName storage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uloží a načte jméno', () => {
    saveLastPlayerName('Marek');
    expect(loadLastPlayerName()).toBe('Marek');
  });

  it('trimuje mezery při ukládání i načítání', () => {
    saveLastPlayerName('  Marek  ');
    expect(localStorage.getItem('kc_last_player_name')).toBe('Marek');
    expect(loadLastPlayerName()).toBe('Marek');
  });

  it('prázdné jméno smaže uloženou hodnotu', () => {
    saveLastPlayerName('Marek');
    saveLastPlayerName('   ');
    expect(loadLastPlayerName()).toBe('');
  });

  it('vrací prázdný string, když nic uloženo není', () => {
    expect(loadLastPlayerName()).toBe('');
  });

  it('nespadne, když localStorage není dostupný', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(loadLastPlayerName()).toBe('');
    expect(() => saveLastPlayerName('Marek')).not.toThrow();
  });
});
