import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';

interface FeatureFlags {
  factionsEnabled: boolean;
  leadersEnabled: boolean;
  loading: boolean;
}

const FeatureFlagsContext = createContext<FeatureFlags>({
  factionsEnabled: false,
  leadersEnabled: false,
  loading: true,
});

export function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<FeatureFlags>({
    factionsEnabled: false,
    leadersEnabled: false,
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const { data } = await supabase.from('feature_flags').select('key, enabled');
      if (cancelled) return;
      const map: Record<string, boolean> = {};
      (data || []).forEach((r: any) => { map[r.key] = r.enabled; });
      setFlags({
        factionsEnabled: !!map['factions_enabled'],
        leadersEnabled: !!map['leaders_enabled'] && !!map['factions_enabled'],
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
