import { useEffect, useState } from 'react';
import { Radio, Plus, ShieldAlert, CheckCircle2, Trash2, Pause, Play, Calendar, ScrollText } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function AdminDash() {
  const { user } = useAuth();
  const [liveActions, setLiveActions] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [students, setStudents] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [editingOppId, setEditingOppId] = useState(null);

  // Live Action form
  const [laTitle, setLaTitle] = useState('');
  const [laStatus, setLaStatus] = useState('LIVE NOW');

  // Opportunity Builder form
  const [oppTitle, setOppTitle] = useState('');
  const [oppCategory, setOppCategory] = useState('Competition');
  const [oppDeadline, setOppDeadline] = useState('2027-01-06');
  const [oppTrack, setOppTrack] = useState('Any');
  const [oppMinYear, setOppMinYear] = useState('0');
  const [oppMinXp, setOppMinXp] = useState('0');
  const [oppUrl, setOppUrl] = useState('https://tinyurl.com/UnstopDEXsphere');

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    loadAdminData();
  }, []);

  async function loadAdminData() {
    const [{ data: actions }, { data: opps }, { data: profs }, { data: logs }] = await Promise.all([
      supabase.from('live_actions').select('*').order('created_at', { ascending: false }),
      supabase.from('opportunities').select('*').order('deadline', { ascending: true }),
      supabase.from('profiles').select('*, student_ids(*)').order('created_at', { ascending: false }),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(20),
    ]);
    if (actions) setLiveActions(actions);
    if (opps) setOpportunities(opps);
    if (profs) setStudents(profs);
    if (logs) setAuditLogs(logs);
  }

  async function handlePublishLiveAction(e) {
    e.preventDefault();
    if (!supabase || !user) return;
    await supabase.from('live_actions').insert({
      title: laTitle,
      status: laStatus,
      description: laTitle,
      action_url: 'https://tinyurl.com/UnstopDEXsphere',
      created_by: user.id,
    });
    setLaTitle('');
    loadAdminData();
  }

  async function toggleLiveAction(la) {
    if (!supabase) return;
    await supabase.from('live_actions').update({ is_active: !la.is_active }).eq('id', la.id);
    loadAdminData();
  }

  async function deleteLiveAction(id) {
    if (!supabase) return;
    await supabase.from('live_actions').delete().eq('id', id);
    loadAdminData();
  }

  async function handleCreateOpportunity(e) {
    e.preventDefault();
    if (!supabase) return;
    const payload = {
      title: oppTitle,
      category: oppCategory,
      deadline: oppDeadline,
      apply_url: oppUrl,
      min_year: Number(oppMinYear),
      required_track: oppTrack,
      min_xp: Number(oppMinXp),
      require_verified_id: true,
    };

    if (editingOppId) {
      await supabase.from('opportunities').update(payload).eq('id', editingOppId);
      setEditingOppId(null);
    } else {
      await supabase.from('opportunities').insert(payload);
    }
    setOppTitle('');
    loadAdminData();
  }

  function startEditOpportunity(opp) {
    setEditingOppId(opp.id);
    setOppTitle(opp.title);
    setOppCategory(opp.category);
    setOppDeadline(opp.deadline);
    setOppTrack(opp.required_track || 'Any');
    setOppMinYear(String(opp.min_year ?? 0));
    setOppMinXp(String(opp.min_xp ?? 0));
    setOppUrl(opp.apply_url);
  }

  async function deleteOpportunity(id) {
    if (!supabase) return;
    await supabase.from('opportunities').delete().eq('id', id);
    loadAdminData();
  }

  async function toggleStudentIdStatus(studentIdRecord) {
    if (!supabase || !studentIdRecord) return;
    const nextStatus = studentIdRecord.status === 'active' ? 'revoked' : 'active';
    await supabase.from('student_ids').update({ status: nextStatus }).eq('id', studentIdRecord.id);
    loadAdminData();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-10">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold text-slate-900">DEXSPHERE Admin Console</h1>
        <p className="text-sm text-slate-600">
          Publish Live Actions, build eligibility-gated Opportunities, manage Student IDs, and inspect Audit Logs.
        </p>
      </div>

      {/* Live Actions Publisher */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 mb-4">
          <Radio className="h-5 w-5 text-indigo-600" />
          <h2 className="font-bold text-slate-900">Live Actions Broadcast Engine</h2>
        </div>

        <form onSubmit={handlePublishLiveAction} className="grid gap-3 sm:grid-cols-4 mb-6">
          <input
            type="text"
            required
            value={laTitle}
            onChange={(e) => setLaTitle(e.target.value)}
            placeholder="Broadcast title..."
            className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={laStatus}
            onChange={(e) => setLaStatus(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="LIVE NOW">LIVE NOW</option>
            <option value="URGENT">URGENT</option>
            <option value="UPDATE">UPDATE</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Publish
          </button>
        </form>

        <div className="space-y-2">
          {liveActions.map((la) => (
            <div key={la.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm">
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {la.status}
                </span>
                <span className="font-medium text-slate-800">{la.title}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleLiveAction(la)}
                  className="rounded p-1 text-slate-600 hover:bg-slate-200"
                  title={la.is_active ? 'Pause' : 'Activate'}
                >
                  {la.is_active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => deleteLiveAction(la.id)}
                  className="rounded p-1 text-red-600 hover:bg-red-100"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Opportunity & Eligibility Condition Builder */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="h-5 w-5 text-indigo-600" />
          <h2 className="font-bold text-slate-900">Opportunity & Eligibility Condition Builder</h2>
        </div>

        <form onSubmit={handleCreateOpportunity} className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={oppTitle}
            onChange={(e) => setOppTitle(e.target.value)}
            placeholder="Opportunity title"
            className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={oppCategory}
            onChange={(e) => setOppCategory(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="Competition">Competition</option>
            <option value="Hackathon">Hackathon</option>
            <option value="Internship">Internship</option>
            <option value="Workshop">Workshop</option>
          </select>
          <input
            type="date"
            required
            value={oppDeadline}
            onChange={(e) => setOppDeadline(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={oppTrack}
            onChange={(e) => setOppTrack(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="Any">Track: Any</option>
            <option value="AI & ML">AI & ML</option>
            <option value="Full-Stack">Full-Stack</option>
            <option value="Cloud">Cloud</option>
            <option value="Cyber">Cyber</option>
            <option value="Product & Business">Product & Business</option>
            <option value="Design & Creator">Design & Creator</option>
            <option value="Open Innovation">Open Innovation</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={oppMinYear}
              onChange={(e) => setOppMinYear(e.target.value)}
              className="rounded-lg border border-slate-300 px-2 py-2 text-sm bg-white"
            >
              <option value="0">Any Year</option>
              <option value="2">2nd Year+</option>
              <option value="3">3rd Year+</option>
              <option value="4">4th Year</option>
            </select>
            <input
              type="number"
              min="0"
              value={oppMinXp}
              onChange={(e) => setOppMinXp(e.target.value)}
              placeholder="Min XP"
              className="rounded-lg border border-slate-300 px-2 py-2 text-sm"
            />
          </div>
          <input
            type="url"
            required
            value={oppUrl}
            onChange={(e) => setOppUrl(e.target.value)}
            placeholder="Apply URL"
            className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            {editingOppId ? 'Update Event' : 'Create Opportunity'}
          </button>
        </form>

        {/* Manage Existing Events & Opportunities */}
        <div className="mt-6 space-y-2">
          {opportunities.map((opp) => (
            <div key={opp.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm">
              <div>
                <span className="font-semibold text-slate-900">{opp.title}</span>
                <span className="ml-2 text-xs text-slate-500">
                  ({opp.category} • {opp.deadline} • Track: {opp.required_track})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEditOpportunity(opp)}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteOpportunity(opp.id)}
                  className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Student Directory & ID Revocation */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 overflow-x-auto">
        <h2 className="font-bold text-slate-900 mb-4">Student Directory & ID Governance (Zero Plaintext PII)</h2>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">DEXSPHERE ID</th>
              <th className="py-2 pr-4">Track</th>
              <th className="py-2 pr-4">E2EE Ciphertext</th>
              <th className="py-2">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map((s) => {
              const sid = Array.isArray(s.student_ids) ? s.student_ids[0] : s.student_ids;
              return (
                <tr key={s.id}>
                  <td className="py-3 pr-4 font-medium text-slate-900">{s.full_name}</td>
                  <td className="py-3 pr-4 font-mono-crypto text-xs">{sid?.dex_id || 'N/A'}</td>
                  <td className="py-3 pr-4 text-slate-600">{s.skill_track}</td>
                  <td className="py-3 pr-4 font-mono-crypto text-xs text-slate-400">
                    {s.encrypted_contact_cipher?.slice(0, 16)}...
                  </td>
                  <td className="py-3">
                    {sid && (
                      <button
                        onClick={() => toggleStudentIdStatus(sid)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          sid.status === 'active'
                            ? 'bg-red-50 text-red-700 hover:bg-red-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {sid.status === 'active' ? (
                          <><ShieldAlert className="h-3.5 w-3.5" /> Revoke</>
                        ) : (
                          <><CheckCircle2 className="h-3.5 w-3.5" /> Reactivate</>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Immutable Security Audit Logs */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 mb-4">
          <ScrollText className="h-5 w-5 text-indigo-600" />
          <h2 className="font-bold text-slate-900">Immutable Security Audit Logs</h2>
        </div>
        <div className="space-y-2 text-xs font-mono-crypto">
          {auditLogs.length === 0 ? (
            <p className="text-slate-500 font-sans">No audit events recorded yet.</p>
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between rounded border border-slate-100 bg-slate-50 px-3 py-2">
                <span className="font-semibold text-slate-800">{log.event_type}</span>
                <span className="text-slate-500">{log.created_at}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
