import { NextResponse } from 'next/server';

// ── /api/viewdns?ip=8.8.8.8  OR  /api/viewdns?domain=google.com ──
// Uses ViewDNS.info for Reverse IP lookup (domains on same IP).
// KEYS: Set VIEWDNS_API_KEY in .env.local

const MOCK_DOMAINS = [
  { name: 'dns.google.com' },
  { name: 'apis.google.com' },
  { name: 'cloud.google.com' },
  { name: 'mail.google.com' },
  { name: 'maps.google.com' },
];

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const ip = searchParams.get('ip');
    const domain = searchParams.get('domain');
    const host = ip || domain;
    if (!host) return NextResponse.json({ error: 'ip or domain param required' }, { status: 400 });

    let domains = [];
    let total = 0;
    const apiKey = process.env.VIEWDNS_API_KEY;

    if (apiKey && apiKey !== 'YOUR_VIEWDNS_KEY_HERE') {
      try {
        const res = await fetch(`https://api.viewdns.info/reverseip/?host=${host}&apikey=${apiKey}&output=json`, { next: { revalidate: 3600 } });
        const data = await res.json();
        if (data?.response?.domains?.name) {
          domains = Array.isArray(data.response.domains.name)
            ? data.response.domains.name.map((n) => ({ name: n }))
            : [{ name: data.response.domains.name }];
          total = parseInt(data.response.domains_found || domains.length);
        }
      } catch (_) { /* Fallback below */ }
    }

    // ── Fallback: HackerTarget (Free, No Key) ──
    if (domains.length === 0) {
      try {
        const htRes = await fetch(`https://api.hackertarget.com/reverseiplookup/?q=${host}`, { next: { revalidate: 3600 } });
        const text = await htRes.text();
        if (!text.includes('error') && !text.includes('No DNS A records found')) {
          const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
          domains = lines.map(name => ({ name }));
          total = domains.length;
        }
      } catch (_) { /* Fallback to mock */ }
    }

    if (domains.length === 0) {
      domains = MOCK_DOMAINS;
      total = MOCK_DOMAINS.length;
    }

    return NextResponse.json({
      domains: domains.slice(0, 20),
      total: total,
      isMock: domains === MOCK_DOMAINS,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
