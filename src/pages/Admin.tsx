import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/lib/supabase';

interface FlagRow {
  key: string;
  enabled: boolean;
  updated_at: string;
}

const FUNCTION_URL = `https://dulmfjhcmvktwdnzpnzy.supabase.co/functions/v1/admin-feature-flags`;

export default function Admin() {
  const [password, setPassword] = useState(() => sessionStorage.getItem('admin_pw') || '');
  const [authed, setAuthed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flags, setFlags] = useState<FlagRow[]>([]);
  const [busy, setBusy] = useState(false);

  const loadFlags = async () => {
    const { data } = await supabase
      .from('feature_flags')
      .select('key, enabled, updated_at')
      .order('key');
    setFlags((data as FlagRow[]) || []);
  };

  useEffect(() => {
    if (authed) loadFlags();
  }, [authed]);

  // Auto-verify if password is in sessionStorage
  useEffect(() => {
    if (password && !authed) {
      verifyPassword(password, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const verifyPassword = async (pw: string, silent = false) => {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(FUNCTION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', password: pw }),
      });
      const json = await r.json();
      if (r.ok && json.ok) {
        sessionStorage.setItem('admin_pw', pw);
        setAuthed(true);
      } else {
        if (!silent) setError(json.error || 'Neplatné heslo');
        sessionStorage.removeItem('admin_pw');
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  const toggleFlag = async (key: string, enabled: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(FUNCTION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set', password, key, enabled }),
      });
      const json = await r.json();
      if (!r.ok) {
        setError(json.error || 'Chyba');
      } else {
        await loadFlags();
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem('admin_pw');
    setAuthed(false);
    setPassword('');
  };

  if (!authed) {
    return (
      <div className="min-h-screen stone-texture flex items-center justify-center p-6">
        <div className="card-gothic rounded p-8 max-w-sm w-full">
          <h1 className="font-medieval text-2xl text-primary text-glow mb-4 text-center">
            🔐 Admin
          </h1>
          <Input
            type="password"
            placeholder="Admin heslo"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && verifyPassword(password)}
            className="bg-background/50 border-border mb-3"
          />
          {error && <p className="text-destructive text-sm mb-3">{error}</p>}
          <Button
            onClick={() => verifyPassword(password)}
            disabled={!password || busy}
            className="w-full font-heading"
          >
            {busy ? '...' : 'Přihlásit'}
          </Button>
        </div>
      </div>
    );
  }

  const labels: Record<string, { name: string; desc: string }> = {
    factions_enabled: {
      name: '⚔️ Hra s frakcemi',
      desc: 'Hráči si volí frakci (Kohorta, Řád svatého Jana, Ministerium Borgia, Collegium Hermeticum) a hrají frakční balíček s combo bonusy.',
    },
    leaders_enabled: {
      name: '👑 Hra s vůdci',
      desc: 'Vyžaduje zapnuté frakce. Hráči si po výběru frakce zvolí vůdce s pasivní a aktivní schopností.',
    },
    hide_tamerlan: {
      name: '🚫 Skrýt Tamerlána – Bič Boží',
      desc: 'Když je zapnuto, karta "Tamerlán – Bič Boží" (ID 501) se nedostane do hry ani do seznamu karet. Užitečné v základním režimu bez frakcí, kde je příliš silná.',
    },
  };

  return (
    <div className="min-h-screen stone-texture flex items-center justify-center p-6">
      <div className="card-gothic rounded p-8 max-w-lg w-full">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-medieval text-2xl text-primary text-glow">🔐 Admin – Funkce</h1>
          <Button onClick={logout} variant="ghost" size="sm" className="font-heading text-xs">
            Odhlásit
          </Button>
        </div>

        {error && (
          <p className="text-destructive text-sm mb-3 bg-destructive/10 border border-destructive/30 rounded p-2">
            {error}
          </p>
        )}

        <div className="space-y-3">
          {flags.map((f) => {
            const meta = labels[f.key] || { name: f.key, desc: '' };
            return (
              <div
                key={f.key}
                className="bg-background/40 border border-border rounded p-4 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="font-heading text-foreground">{meta.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{meta.desc}</p>
                  <p className="text-[10px] text-muted-foreground/60 mt-2">
                    Naposledy: {new Date(f.updated_at).toLocaleString('cs-CZ')}
                  </p>
                </div>
                <Switch
                  checked={f.enabled}
                  disabled={busy}
                  onCheckedChange={(checked) => toggleFlag(f.key, checked)}
                />
              </div>
            );
          })}
        </div>

        <p className="text-xs text-muted-foreground mt-6 text-center">
          Změny se okamžitě projeví u všech aktivních hráčů.
        </p>
      </div>
    </div>
  );
}
