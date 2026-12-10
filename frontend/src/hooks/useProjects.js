import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export function useProjects(limit = null) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    let query = supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });

    if (limit) {
      query = query.eq('status', 'open').limit(limit);
    }

    query.then(({ data, error: err }) => {
      if (!active) return;
      if (err) setError(err.message);
      else if (data) setProjects(data);
      setLoading(false);
    });
    return () => { active = false; };
  }, [limit]);

  return { projects, setProjects, loading, error };
}
