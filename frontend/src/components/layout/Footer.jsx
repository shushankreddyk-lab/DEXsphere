import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 py-10 text-sm text-slate-600">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div>
          <span className="font-bold text-slate-900">DEXSPHERE</span> — Student Developer Community & Campus Innovation Network
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <a
            href="https://tinyurl.com/UnstopDEXsphere"
            target="_blank"
            rel="noreferrer"
            className="hover:text-indigo-600"
          >
            Unstop Hub
          </a>
          <a
            href="https://www.linkedin.com/company/dexsphere/"
            target="_blank"
            rel="noreferrer"
            className="hover:text-indigo-600"
          >
            LinkedIn
          </a>
          <a
            href="https://whatsapp.com/channel/0029VbA2uqUDeON1D6ZgeD3y"
            target="_blank"
            rel="noreferrer"
            className="hover:text-emerald-600"
          >
            WhatsApp Channel
          </a>
          <a href="mailto:noreply.dexsphere@gmail.com" className="hover:text-indigo-600">
            noreply.dexsphere@gmail.com
          </a>
          <Link to="/privacy" className="hover:text-indigo-600">Privacy</Link>
          <Link to="/terms" className="hover:text-indigo-600">Terms</Link>
          <Link to="/conduct" className="hover:text-indigo-600">Code of Conduct</Link>
        </div>
      </div>
    </footer>
  );
}
