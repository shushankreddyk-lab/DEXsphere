import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 py-8 text-sm text-slate-600">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="DEXSPHERE" className="h-8 w-auto object-contain" />
          <span className="text-xs text-slate-500">Student Developer Community &amp; Campus Innovation Network</span>
        </div>

        <div className="flex items-center gap-4">
          <a
            href="https://tinyurl.com/UnstopDEXsphere"
            target="_blank"
            rel="noreferrer"
            title="Unstop Hub"
            aria-label="Unstop Hub"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white hover:border-[#1D6CE0] transition"
          >
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#1D6CE0] text-[10px] font-bold text-white">U</span>
          </a>
          <a
            href="https://www.linkedin.com/company/dexsphere/"
            target="_blank"
            rel="noreferrer"
            title="LinkedIn"
            aria-label="LinkedIn"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white hover:border-[#0A66C2] transition"
          >
            <svg className="h-4 w-4 fill-[#0A66C2]" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
            </svg>
          </a>
          <a
            href="https://whatsapp.com/channel/0029VbA2uqUDeON1D6ZgeD3y"
            target="_blank"
            rel="noreferrer"
            title="WhatsApp Channel"
            aria-label="WhatsApp Channel"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white hover:border-[#25D366] transition"
          >
            <svg className="h-4 w-4 fill-[#25D366]" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.12c-.25.7-1.44 1.34-2 1.42-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.37-5.15-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.25.6.85 2.08.93 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.17-.32.38-.45.51-.15.15-.31.31-.13.61.18.3.79 1.3 1.7 2.11 1.17 1.04 2.15 1.36 2.45 1.51.3.15.48.13.66-.08.18-.21.76-.89.96-1.19.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.08.12.08.71-.17 1.41z" />
            </svg>
          </a>
          <a
            href="mailto:noreply.dexsphere@gmail.com"
            title="Email DEXSPHERE"
            aria-label="Email DEXSPHERE"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0F2347] hover:border-[#C9A227] transition"
          >
            <Mail className="h-4 w-4" />
          </a>

          <span className="h-4 w-px bg-slate-300" />

          <div className="flex items-center gap-3 text-xs font-medium text-slate-500">
            <Link to="/privacy" className="hover:text-[#1D6CE0]">Privacy</Link>
            <Link to="/terms" className="hover:text-[#1D6CE0]">Terms</Link>
            <Link to="/conduct" className="hover:text-[#1D6CE0]">Code of Conduct</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
