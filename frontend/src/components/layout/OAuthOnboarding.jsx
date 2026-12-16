import { useState } from 'react';
import { ShieldCheck, AlertCircle, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { encryptContact } from '../../lib/crypto';

export default function OAuthOnboarding() {
  const { user, profile, loading, onboardingOpen, closeOnboarding, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.user_metadata?.full_name || '');
  const [college, setCollege] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('2');
  const [skillTrack, setSkillTrack] = useState('AI & ML');
  const [privateContact, setPrivateContact] = useState('');
  const [vaultPassphrase, setVaultPassphrase] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading || !user || profile || !onboardingOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (vaultPassphrase.length < 8) {
      setError('Vault passphrase must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const { iv, ciphertext } = await encryptContact(privateContact, vaultPassphrase, user.email);
      let savedRef = null;
      try {
        savedRef = localStorage.getItem('dexsphere_ref');
      } catch {
        savedRef = null;
      }
      const { error: insertError } = await supabase.from('profiles').upsert(
        {
          id: user.id,
          email: user.email,
          full_name: fullName,
          college,
          year_of_study: Number(yearOfStudy),
          skill_track: skillTrack,
          role: 'student',
          encrypted_contact_iv: iv,
          encrypted_contact_cipher: ciphertext,
          ...(savedRef ? { referred_by_dex_id: savedRef } : {}),
        },
        { onConflict: 'id' }
      );
      if (insertError) throw insertError;
      await refreshProfile();
    } catch (err) {
      setError(err.message || 'Failed to complete onboarding.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Complete Your DEXSPHERE ID</h2>
          </div>
          <button onClick={closeOnboarding} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-slate-600 mb-4">
          Set your campus profile and E2EE vault passphrase to mint your cryptographic Student ID.
        </p>

        {error && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={college}
            onChange={(e) => setCollege(e.target.value)}
            placeholder="College / Campus"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={yearOfStudy}
              onChange={(e) => setYearOfStudy(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="1">1st Year</option>
              <option value="2">2nd Year</option>
              <option value="3">3rd Year</option>
              <option value="4">4th Year</option>
            </select>
            <select
              value={skillTrack}
              onChange={(e) => setSkillTrack(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="AI & ML">AI & ML</option>
              <option value="Full-Stack">Full-Stack</option>
              <option value="Cloud">Cloud</option>
              <option value="Cyber">Cyber</option>
              <option value="Product & Business">Product & Business</option>
              <option value="Design & Creator">Design & Creator</option>
              <option value="Open Innovation">Open Innovation</option>
            </select>
          </div>
          <input
            type="text"
            required
            value={privateContact}
            onChange={(e) => setPrivateContact(e.target.value)}
            placeholder="Private Contact (Encrypted locally)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="password"
            required
            value={vaultPassphrase}
            onChange={(e) => setVaultPassphrase(e.target.value)}
            placeholder="E2EE Vault Passphrase (8+ chars)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Minting ID...' : 'Mint DEXSPHERE Student ID'}
          </button>
        </form>
      </div>
    </div>
  );
}
