import { NextResponse } from 'next/server';

// ── /api/shodan?ip=8.8.8.8 ──
// Uses Shodan to return open ports, services, OS, vulns.
// KEYS: Set SHODAN_API_KEY in .env.local

const MOCK_SHODAN = {
  ports: [80, 443, 53, 8080],
  os: null,
  org: 'Google LLC',
  hostnames: ['dns.google', '8.8.8.8.nip.io'],
  services: [
    { port: 80, transport: 'tcp', product: 'nginx', version: '1.24.0' },
    { port: 443, transport: 'tcp', product: 'nginx', version: '1.24.0' },
    { port: 53, transport: 'udp', product: 'Google DNS', version: '' },
  ],
  vulns: [],
  isMock: true,
};

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const ip = searchParams.get('ip');
    if (!ip) return NextResponse.json({ error: 'ip param required' }, { status: 400 });

    const apiKey = process.env.SHODAN_API_KEY;
    if (!apiKey || apiKey === 'YOUR_SHODAN_KEY_HERE') {
      return NextResponse.json(MOCK_SHODAN);
    }

    let res;
    try {
      res = await fetch(
        `https://api.shodan.io/shodan/host/${ip}?key=${apiKey}`,
        { next: { revalidate: 3600 } }
      );
    } catch (e) {
      return NextResponse.json(MOCK_SHODAN);
    }

    if (!res.ok) {
      // Fallback to mock on rate limits, unauthorized, etc
      return NextResponse.json(MOCK_SHODAN);
    }

    const data = await res.json();

    const services = (data.data || []).map((s) => ({
      port: s.port,
      transport: s.transport,
      product: s.product || '',
      version: s.version || '',
      banner: s.data?.slice(0, 80) || '',
    }));

    return NextResponse.json({
      ports: data.ports || [],
      os: data.os || null,
      org: data.org || '',
      hostnames: data.hostnames || [],
      services,
      vulns: Object.keys(data.vulns || {}),
      isMock: false,
    });
  } catch (err) {
    return NextResponse.json(MOCK_SHODAN);
  }
}
