import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { CheckCircle2, XCircle, Download, Lock, Unlock, ShieldCheck, Copy, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { evaluateOpportunity } from '../lib/conditions';
import { decryptContact } from '../lib/crypto';

export default function StudentDash() {
  const { user, profile, studentId, pendingOpportunity, setPendingOpportunity, refreshProfile } = useAuth();
  const { addToast } = useToast();
  const [opportunities, setOpportunities] = useState([]);
  const [applications, setApplications] = useState({});
  const [vaultPassphrase, setVaultPassphrase] = useState('');
  const [decryptedContact, setDecryptedContact] = useState('');
  const [vaultError, setVaultError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [pwUpdating, setPwUpdating] = useState(false);
  const [legacyDexInput, setLegacyDexInput] = useState('');
  const [claimingLegacy, setClaimingLegacy] = useState(false);
  const [projects, setProjects] = useState([]);
  const [teamRequests, setTeamRequests] = useState([]);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projTrack, setProjTrack] = useState('Any');
  const [searchQuery, setSearchQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState('All');
  const passRef = useRef(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user) return;

    supabase
      .from('opportunities')
      .select('*')
      .order('deadline', { ascending: true })
      .then(({ data }) => {
        if (data) setOpportunities(data);
      });

    supabase
      .from('applications')
      .select('*')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (data) {
          const map = {};
          data.forEach((a) => { map[a.opportunity_id] = a.receipt_code; });
          setApplications(map);
        }
      });

    supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setProjects(data);
      });

    supabase
      .from('team_requests')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setTeamRequests(data);
      });
  }, [user]);

  async function handleRegister(opp) {
    if (!supabase || !user) return;
    const { data: receipt, error } = await supabase.rpc('apply_for_opportunity', {
      p_opportunity_id: opp.id,
    });
    if (error) {
      addToast(error.message || 'Registration failed.', 'error');
      return;
    }
    setApplications((prev) => ({ ...prev, [opp.id]: receipt }));
    setPendingOpportunity(null);
    addToast(`Registered! Receipt: ${receipt} (+25 XP)`);
    await refreshProfile();
  }

  async function handleDecryptVault(e) {
    e.preventDefault();
    setVaultError('');
    try {
      const plain = await decryptContact(
        profile.encrypted_contact_iv,
        profile.encrypted_contact_cipher,
        vaultPassphrase,
        profile.email
      );
      setDecryptedContact(plain);
      addToast('E2EE Vault decrypted locally.');
    } catch {
      setVaultError('Decryption failed. Verify your vault passphrase.');
      addToast('Decryption failed.', 'error');
    }
  }

  function handleDownloadPass() {
    const canvas = passRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${studentId?.dex_id || 'DEXSPHERE-ID'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  const verifyUrl = studentId
    ? `${window.location.origin}/verify/${studentId.dex_id}?sig=${studentId.signature?.slice(0, 16)}`
    : '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {profile?.full_name}</h1>
          <p className="text-sm text-slate-600">
            {profile?.college} • Year {profile?.year_of_study} • {profile?.skill_track}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm">
            <span className="text-slate-500">XP Balance:</span>{' '}
            <span className="font-bold text-indigo-600">{profile?.xp ?? 0} XP</span>
          </div>
        </div>
      </div>

      {/* Digital Member Pass & E2EE Vault */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div ref={passRef} className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-indigo-600" />
              <h2 className="font-bold text-slate-900">My DEXSPHERE Digital Pass</h2>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                studentId?.status === 'active'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {studentId?.status === 'active' ? 'ACTIVE' : 'REVOKED'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 rounded-lg border border-slate-200 bg-slate-50 p-5">
            <div className="space-y-1.5">
              <div className="text-xs text-slate-500 uppercase tracking-wider">DEXSPHERE ID</div>
              <div className="font-mono-crypto text-xl font-bold text-slate-900">
                {studentId?.dex_id || 'PENDING_MINT'}
              </div>
              <div className="text-xs text-slate-600">{profile?.full_name} • {profile?.college}</div>
              <div className="font-mono-crypto text-[11px] text-slate-400">
                HMAC: {studentId?.signature?.slice(0, 20)}...
              </div>
              {Array.isArray(studentId?.badges) && studentId.badges.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {studentId.badges.map((b) => (
                    <span
                      key={b}
                      className="rounded-full border border-[#C9A227]/30 bg-[#C9A227]/10 px-2 py-0.5 text-[10px] font-semibold text-[#9A7B16]"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {verifyUrl && (
              <div className="rounded-lg bg-white p-2 border border-slate-200">
                <QRCodeCanvas value={verifyUrl} size={96} />
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={handleDownloadPass}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export QR Pass (PNG)
            </button>
            {verifyUrl && (
              <button
                onClick={() => {
                  navigator.clipboard.writeText(verifyUrl);
                  setCopiedLink(true);
                  addToast('Verification link copied!');
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedLink ? 'Copied Verify Link' : 'Copy Shareable Link'}
              </button>
            )}
            {studentId?.dex_id && (
              <button
                type="button"
                onClick={() => {
                  const refUrl = `${window.location.origin}/?ref=${studentId.dex_id}`;
                  navigator.clipboard.writeText(refUrl);
                  addToast('Referral link copied! (+25 XP per invite)');
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-[#C9A227]/40 bg-[#C9A227]/10 px-4 py-2 text-xs font-semibold text-[#9A7B16] hover:bg-[#C9A227]/20"
              >
                <Copy className="h-4 w-4" />
                Copy Referral Link (+25 XP)
              </button>
            )}
          </div>

          {/* Claim Pre-Issued Unstop DEX ID */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!supabase || !legacyDexInput.trim()) return;
              setClaimingLegacy(true);
              const { data, error } = await supabase.rpc('claim_legacy_dex_id', {
                p_dex_id: legacyDexInput.trim().toUpperCase(),
              });
              setClaimingLegacy(false);
              if (error) {
                addToast(error.message, 'error');
              } else {
                setLegacyDexInput('');
                addToast(`Claimed ${data}! (+50 XP)`);
                await refreshProfile();
              }
            }}
            className="mt-4 pt-4 border-t border-slate-100 flex gap-2"
          >
            <input
              type="text"
              value={legacyDexInput}
              onChange={(e) => setLegacyDexInput(e.target.value)}
              placeholder="Have an Unstop DEX ID? (e.g. DEXURUV7074)"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono-crypto text-xs uppercase"
            />
            <button
              type="submit"
              disabled={claimingLegacy}
              className="rounded-lg bg-[#0F2347] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D6CE0] disabled:opacity-50"
            >
              {claimingLegacy ? 'Claiming...' : 'Sync DEX ID'}
            </button>
          </form>
        </div>

        {/* Local E2EE Vault */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="h-5 w-5 text-indigo-600" />
            <h2 className="font-bold text-slate-900">Local E2EE Private Contact Vault</h2>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 font-mono-crypto text-xs text-slate-600 space-y-1 mb-4 break-all">
            <div><span className="font-semibold text-slate-800">IV (96-bit):</span> {profile?.encrypted_contact_iv}</div>
            <div><span className="font-semibold text-slate-800">Ciphertext:</span> {profile?.encrypted_contact_cipher?.slice(0, 48)}...</div>
          </div>

          <form onSubmit={handleDecryptVault} className="flex gap-2">
            <input
              type="password"
              required
              value={vaultPassphrase}
              onChange={(e) => setVaultPassphrase(e.target.value)}
              placeholder="Enter account password to decrypt locally"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Unlock className="h-3.5 w-3.5" />
              Decrypt
            </button>
          </form>

          {vaultError && <p className="mt-2 text-xs text-red-600">{vaultError}</p>}
          {decryptedContact && (
            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              <strong>Decrypted Contact:</strong> {decryptedContact}
            </div>
          )}

          {/* Change Account Password */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!supabase || newPassword.length < 10) {
                addToast('Password must be at least 10 characters.', 'error');
                return;
              }
              setPwUpdating(true);
              const { error } = await supabase.auth.updateUser({ password: newPassword });
              setPwUpdating(false);
              if (error) {
                addToast(error.message, 'error');
              } else {
                setNewPassword('');
                addToast('Password updated successfully!');
              }
            }}
            className="mt-5 pt-4 border-t border-slate-100 flex gap-2"
          >
            <input
              type="password"
              required
              minLength={10}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New account password (10+ chars)"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={pwUpdating}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {pwUpdating ? 'Saving...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>

      {/* Search & Pill Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search opportunities or squads..."
          className="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
        />
        <div className="flex flex-wrap gap-1.5">
          {['All', 'AI & ML', 'Full-Stack', 'Cloud', 'Cyber', 'Open Only'].map((pill) => (
            <button
              key={pill}
              type="button"
              onClick={() => setTrackFilter(pill)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                trackFilter === pill
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {pill}
            </button>
          ))}
        </div>
      </div>

      {/* Deterministic Eligibility Condition Engine */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-4">Opportunity Eligibility Engine</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {opportunities
            .filter((opp) => {
              const matchesSearch = !searchQuery || opp.title.toLowerCase().includes(searchQuery.toLowerCase());
              const matchesPill =
                trackFilter === 'All' ||
                trackFilter === 'Open Only' ||
                opp.required_track === 'Any' ||
                opp.required_track === trackFilter;
              return matchesSearch && matchesPill;
            })
            .map((opp) => {
            const { eligible, checks } = evaluateOpportunity(opp, profile, studentId);
            const receipt = applications[opp.id];
            const isHighlighted = pendingOpportunity?.id === opp.id;

            return (
              <div
                key={opp.id}
                className={`rounded-xl border p-6 bg-white ${
                  isHighlighted ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                    {opp.category}
                  </span>
                  <span className="text-xs text-slate-500">Deadline: {opp.deadline}</span>
                </div>
                <h3 className="font-bold text-slate-900">{opp.title}</h3>

                <div className="mt-4 space-y-2">
                  {checks.map((c) => (
                    <div key={c.key} className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">{c.label} ({c.required})</span>
                      <span className={`inline-flex items-center gap-1 font-medium ${c.passed ? 'text-emerald-700' : 'text-red-600'}`}>
                        {c.passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                        {c.actual}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  {receipt ? (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 font-mono-crypto">
                      Registered • Receipt: {receipt}
                    </div>
                  ) : eligible ? (
                    <button
                      onClick={() => handleRegister(opp)}
                      className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Register Now (+25 XP)
                    </button>
                  ) : (
                    <button
                      disabled
                      className="w-full rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-400 cursor-not-allowed"
                    >
                      Locked — Unmet Eligibility Conditions
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Teammate & Project Pairing */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Teammate &amp; Project Pairing</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!supabase || !user) return;
            const { data, error } = await supabase
              .from('projects')
              .insert({ owner_id: user.id, title: projTitle, description: projDesc, needed_track: projTrack })
              .select()
              .single();
            if (error) {
              addToast(error.message, 'error');
            } else {
              setProjects((prev) => [data, ...prev]);
              setProjTitle('');
              setProjDesc('');
              addToast('Project posted for teammate pairing!');
            }
          }}
          className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-4"
        >
          <input
            type="text"
            required
            value={projTitle}
            onChange={(e) => setProjTitle(e.target.value)}
            placeholder="Project / Hackathon Squad Title"
            className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <select
            value={projTrack}
            onChange={(e) => setProjTrack(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
          >
            <option value="Any">Needed: Any Track</option>
            <option value="AI & ML">AI & ML</option>
            <option value="Full-Stack">Full-Stack</option>
            <option value="Cloud">Cloud</option>
            <option value="Cyber">Cyber</option>
            <option value="Product & Business">Product & Business</option>
            <option value="Design & Creator">Design & Creator</option>
            <option value="Open Innovation">Open Innovation</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Post Squad
          </button>
          <input
            type="text"
            required
            value={projDesc}
            onChange={(e) => setProjDesc(e.target.value)}
            placeholder="Short pitch & what teammates you are looking for..."
            className="sm:col-span-4 rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </form>

        <div className="grid gap-4 md:grid-cols-2">
          {projects
            .filter((p) => {
              const matchesSearch = !searchQuery || p.title.toLowerCase().includes(searchQuery.toLowerCase());
              const matchesPill =
                trackFilter === 'All' ||
                (trackFilter === 'Open Only' ? p.status === 'open' : p.needed_track === trackFilter);
              return matchesSearch && matchesPill;
            })
            .map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {p.needed_track}
                  </span>
                  <span className="text-[11px] font-medium text-emerald-700 uppercase">{p.status}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm">{p.title}</h3>
                <p className="mt-1 text-xs text-slate-600">{p.description}</p>
              </div>
              {p.owner_id === user?.id ? (
                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const next = p.status === 'open' ? 'closed' : 'open';
                      const { error } = await supabase.from('projects').update({ status: next }).eq('id', p.id);
                      if (!error) {
                        setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: next } : x)));
                        addToast(`Squad marked ${next}.`);
                      }
                    }}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {p.status === 'open' ? 'Close Squad' : 'Reopen Squad'}
                  </button>
                  {teamRequests
                    .filter((r) => r.project_id === p.id)
                    .map((r) => (
                      <div key={r.id} className="flex items-center justify-between gap-2 rounded bg-slate-50 p-2 text-xs">
                        <span className="text-slate-700 truncate">{r.message || 'Join request'}</span>
                        {r.status === 'pending' ? (
                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                await supabase.from('team_requests').update({ status: 'accepted' }).eq('id', r.id);
                                setTeamRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'accepted' } : x)));
                                addToast('Request accepted!');
                              }}
                              className="rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await supabase.from('team_requests').update({ status: 'rejected' }).eq('id', r.id);
                                setTeamRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'rejected' } : x)));
                                addToast('Request rejected.');
                              }}
                              className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="font-semibold uppercase text-[10px] text-slate-500">{r.status}</span>
                        )}
                      </div>
                    ))}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    const { error } = await supabase.from('team_requests').insert({
                      project_id: p.id,
                      requester_id: user.id,
                      message: `Interested in joining (${profile?.skill_track || 'Builder'})`,
                    });
                    if (error) addToast(error.message, 'error');
                    else addToast('Squad join request sent!');
                  }}
                  className="mt-4 w-full rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Request to Join Squad
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* DEX ID Perks */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">DEX ID Perks &amp; Developer Credits</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { name: 'GitHub Student Pack', desc: 'Free Pro tools, Copilot, domains & cloud credits.' },
            { name: 'Azure for Students', desc: '$100 free cloud credit with no credit card required.' },
            { name: 'Figma Education', desc: 'Free Figma Professional plan for verified students.' },
            { name: 'Google Cloud Credits', desc: 'Starter credits for AI, Cloud Run & BigQuery labs.' },
          ].map((perk) => (
            <div key={perk.name} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="font-bold text-slate-900 text-sm">{perk.name}</div>
              <p className="mt-1 text-xs text-slate-600">{perk.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
