export default function Legal({ type }) {
  const content = {
    privacy: {
      title: 'Privacy Policy',
      body: 'DEXSPHERE encrypts private student contact details client-side using Web Crypto AES-GCM 256-bit encryption with unique 96-bit IVs before transmission. Public /verify/:id endpoints expose only non-PII credential fields (Name, DEXSPHERE ID, College, Year/Track, Badges, and Status).',
    },
    terms: {
      title: 'Terms of Service',
      body: 'DEXSPHERE Student IDs are issued for educational, competition, and verification purposes. Misrepresentation, automated scraping, or attempting to bypass eligibility or security controls will result in immediate ID revocation.',
    },
    conduct: {
      title: 'Code of Conduct',
      body: 'DEXSPHERE is an inclusive, cross-disciplinary student builder network. All participants, sponsors, and organizers must maintain respectful, harassment-free collaboration across all events, hackathons, and community channels.',
    },
  }[type];

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 space-y-4">
      <h1 className="text-3xl font-bold text-slate-900">{content.title}</h1>
      <p className="text-sm text-slate-600 leading-relaxed">{content.body}</p>
      <p className="text-xs text-slate-500 pt-4">
        Questions or security disclosures: <a href="mailto:noreply.dexsphere@gmail.com" className="text-indigo-600 hover:underline">noreply.dexsphere@gmail.com</a>
      </p>
    </div>
  );
}
