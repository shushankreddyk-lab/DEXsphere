import { Link } from 'react-router-dom';
import { Shield, LogOut, LayoutDashboard, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, profile, openAuthModal, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="DEXSPHERE" className="h-8 w-8 object-contain" />
          <span className="text-lg font-extrabold tracking-tight text-[#0F2347]">
            DEX<span className="text-[#C9A227]">SPHERE</span>
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600">
          <a href="/#ecosystem" className="hover:text-slate-900">Ecosystem</a>
          <a href="/#events-arena" className="hover:text-slate-900">Events & Arena</a>
          <Link to={user ? '/dashboard' : '/#id-lab'} className="hover:text-slate-900">Student ID Lab</Link>
          <Link to="/verify" className="hover:text-slate-900">Verify ID</Link>
          <a href="/#dev-agency" className="hover:text-slate-900">Dev Agency</a>
        </nav>

        <div className="flex items-center gap-2.5">
          {user && profile ? (
            <>
              <Link
                to={profile.role === 'admin' ? '/admin' : '/dashboard'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                {profile.role === 'admin' ? 'Admin' : 'My ID Lab'}
              </Link>
              <button
                onClick={signOut}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </>
          ) : (
            <button
              onClick={() => openAuthModal(null)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Shield className="h-3.5 w-3.5" />
              Claim DEX ID
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
