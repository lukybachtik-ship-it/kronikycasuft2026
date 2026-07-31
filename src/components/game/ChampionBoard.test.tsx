import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const limitMock = vi.fn();

vi.mock('@/lib/supabase', () => {
  const builder: Record<string, unknown> = {};
  builder.select = vi.fn(() => builder);
  builder.order = vi.fn(() => builder);
  builder.limit = vi.fn((n: number) => limitMock(n));
  return {
    supabase: {
      from: vi.fn(() => builder),
    },
  };
});

import { ChampionBoard } from './ChampionBoard';
import { supabase } from '@/lib/supabase';

const rows = [
  { name: 'Alfa', games: 10, wins: 6 },
  { name: 'Beta', games: 7, wins: 3 },
  { name: 'Gama', games: 5, wins: 1 },
];

beforeEach(() => {
  vi.clearAllMocks();
  limitMock.mockImplementation(() => ({
    then: (cb: (r: { data: typeof rows }) => void) => {
      cb({ data: rows });
      return Promise.resolve();
    },
  }));
});

describe('ChampionBoard', () => {
  it('načítá pouze 3 hráče z databáze', async () => {
    render(<ChampionBoard />);
    await waitFor(() => expect(screen.getByText(/Alfa/)).toBeInTheDocument());
    expect(supabase.from).toHaveBeenCalledWith('player_stats');
    expect(limitMock).toHaveBeenCalledWith(3);
  });

  it('zobrazí šampiona a zbylé dva hráče se správným pořadím', async () => {
    render(<ChampionBoard />);
    await waitFor(() => expect(screen.getByText(/Alfa/)).toBeInTheDocument());

    expect(screen.getByText(/Šampion Kronik Času/)).toBeInTheDocument();
    expect(screen.getByText(/Alfa/).textContent).toContain('10');
    expect(screen.getByText('2. Beta')).toBeInTheDocument();
    expect(screen.getByText('3. Gama')).toBeInTheDocument();
    expect(screen.queryByText(/4\./)).not.toBeInTheDocument();
  });

  it('nerenderuje nic, když nejsou data', async () => {
    limitMock.mockImplementation(() => ({
      then: (cb: (r: { data: typeof rows }) => void) => {
        cb({ data: [] });
        return Promise.resolve();
      },
    }));
    const { container } = render(<ChampionBoard />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
