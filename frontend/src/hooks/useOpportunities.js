import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export function useOpportunities(fallback = []) {
  const [opportunities, setOpportunities] = useState(fallback);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    supabase
      .from('opportunities')
      .select('*')
      .order('deadline', { ascending: true })
      .then(({ data, error: err }) => {
        if (!active) return;
        if (err) setError(err.message);
        else if (data && data.length > 0) setOpportunities(data);
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return { opportunities, setOpportunities, loading, error };
}
