import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Search, ShieldCheck, ShieldAlert } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const DEX_ID_REGEX = /^DEX[A-Z0-9]{8}$/;

export default function Verify() {
  const { dexId } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(dexId || '');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (dexId) {
      verifyId(dexId);
    }
  }, [dexId]);

  async function verifyId(idToVerify) {
    const clean = idToVerify.trim().toUpperCase();
    setError('');
    setResult(null);

    if (!DEX_ID_REGEX.test(clean)) {
      setError('Invalid DEXSPHERE ID format. Expected DEX followed by 8 unambiguous characters.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase Edge Function is not configured in .env.local.');
      return;
    }

    setLoading(true);
    let verifiedData = null;
    const { data: fnData, error: fnError } = await supabase.functions.invoke('verify', {
      body: { dex_id: clean },
    });

    if (!fnError && fnData) {
      verifiedData = fnData;
    } else {
      const { data: rpcData } = await supabase.rpc('verify_dex_id', { p_dex_id: clean });
      if (rpcData) verifiedData = rpcData;
    }
    setLoading(false);

    if (!verifiedData) {
      setError('Student ID not found or not yet claimed.');
      return;
    }
    setResult(verifiedData);
  }

  function handleSearch(e) {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/verify/${query.trim().toUpperCase()}`);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Public Student ID Verifier</h1>
        <p className="mt-2 text-sm text-slate-600">
          Zero-PII cryptographic verification for recruiters, campus coordinators, and sponsors.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2 mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter DEXSPHERE ID (e.g. DEXU385K3PB)"
          className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 font-mono-crypto text-sm uppercase focus:border-indigo-600 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Search className="h-4 w-4" />
          Verify
        </button>
      </form>

      {loading && <div className="text-center text-sm text-slate-500">Verifying HMAC-SHA256 signature...</div>}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <div className="font-mono-crypto text-lg font-bold text-slate-900">{result.dex_id}</div>
            {result.status === 'active' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                Verified Active Credential
              </span>
            ) : result.status === 'pre_issued' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C9A227]/15 px-3 py-1 text-xs font-semibold text-[#9A7B16]">
                <ShieldCheck className="h-4 w-4" />
                Pre-Issued Unstop ID (Pending Claim)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                <ShieldAlert className="h-4 w-4" />
                Revoked Credential
              </span>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Full Name</dt>
              <dd className="font-semibold text-slate-900">{result.full_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">College / Campus</dt>
              <dd className="font-semibold text-slate-900">{result.college}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Year & Track</dt>
              <dd className="font-semibold text-slate-900">
                {result.year_of_study ? `Year ${result.year_of_study} • ${result.skill_track}` : result.skill_track || 'N/A'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Issued Date</dt>
              <dd className="font-mono-crypto text-xs text-slate-700">
                {result.issued_at ? new Date(result.issued_at).toLocaleDateString() : 'Pre-Issued • DEX Duel 2027'}
              </dd>
            </div>
          </dl>
          {Array.isArray(result.badges) && result.badges.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
              {result.badges.map((badge) => (
                <span
                  key={badge}
                  className="rounded-full border border-[#C9A227]/30 bg-[#C9A227]/10 px-2.5 py-0.5 text-xs font-semibold text-[#9A7B16]"
                >
                  {badge}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
