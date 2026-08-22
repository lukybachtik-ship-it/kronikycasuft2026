import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';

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
  { name: 'Delta', games: 4, wins: 2 },
  { name: 'Epsilon', games: 4, wins: 1 },
  { name: 'Zeta', games: 3, wins: 2 },
  { name: 'Eta', games: 3, wins: 1 },
  { name: 'Theta', games: 2, wins: 1 },
  { name: 'Iota', games: 2, wins: 0 },
  { name: 'Kappa', games: 1, wins: 1 },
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
  it('načítá 10 hráčů z databáze', async () => {
    render(<ChampionBoard />);
    await waitFor(() => expect(screen.getByText(/Alfa/)).toBeInTheDocument());
    expect(supabase.from).toHaveBeenCalledWith('player_stats');
    expect(limitMock).toHaveBeenCalledWith(10);
  });

  it('zobrazí šampiona a první dva následovníky, skryje 4. místo', async () => {
    render(<ChampionBoard />);
    await waitFor(() => expect(screen.getByText(/Alfa/)).toBeInTheDocument());

    expect(screen.getByText(/Šampion Kronik Času/)).toBeInTheDocument();
    expect(screen.getByText(/Alfa/).textContent).toContain('10');
    expect(screen.getByText(/Alfa/).textContent).toContain('60%');
    expect(screen.getByText('2. Beta')).toBeInTheDocument();
    expect(screen.getByText('3. Gama')).toBeInTheDocument();
    expect(screen.queryByText(/4\. Delta/)).not.toBeInTheDocument();
  });

  it('po rozkliknutí zobrazí top 10', async () => {
    render(<ChampionBoard />);
    await waitFor(() => expect(screen.getByText(/Alfa/)).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /Zobrazit top 10/ }));

    await waitFor(() => expect(screen.getByText('10. Kappa')).toBeInTheDocument());
    expect(screen.getByText('4. Delta')).toBeInTheDocument();
    expect(screen.getByText(/100%/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Skrýt/ })).toBeInTheDocument();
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
