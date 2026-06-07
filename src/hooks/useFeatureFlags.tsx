import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';

interface FeatureFlags {
  factionsEnabled: boolean;
  leadersEnabled: boolean;
  hideTamerlan: boolean;
  loading: boolean;
}

const FeatureFlagsContext = createContext<FeatureFlags>({
  factionsEnabled: false,
  leadersEnabled: false,
  hideTamerlan: false,
  loading: true,
});

// Module-level set of hidden card IDs, consumed by deck builders and card list.
export const HIDDEN_CARD_IDS = new Set<number>();

export function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<FeatureFlags>({
    factionsEnabled: false,
    leadersEnabled: false,
    hideTamerlan: false,
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const { data } = await supabase.from('feature_flags').select('key, enabled');
      if (cancelled) return;
      const map: Record<string, boolean> = {};
      (data || []).forEach((r: any) => { map[r.key] = r.enabled; });
      const hideTamerlan = !!map['hide_tamerlan'];
      HIDDEN_CARD_IDS.clear();
      if (hideTamerlan) HIDDEN_CARD_IDS.add(501);
      setFlags({
        factionsEnabled: !!map['factions_enabled'],
        leadersEnabled: !!map['leaders_enabled'] && !!map['factions_enabled'],
        hideTamerlan,
        loading: false,
      });
    };
    load();

    const channel = supabase
      .channel('feature_flags_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'feature_flags' }, () => {
        load();
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <FeatureFlagsContext.Provider value={flags}>{children}</FeatureFlagsContext.Provider>
  );
}

export function useFeatureFlags() {
  return useContext(FeatureFlagsContext);
}
