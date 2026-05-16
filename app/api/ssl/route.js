import { NextResponse } from 'next/server';

// ── /api/ssl?domain=google.com ──
// Fetches SSL certificate data from crt.sh (free, no key required).

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get('domain');
    if (!domain) return NextResponse.json({ error: 'domain param required' }, { status: 400 });

    // crt.sh for certificate transparency log data
    const res = await fetch(
      `https://crt.sh/?q=${encodeURIComponent(domain)}&output=json`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) throw new Error('crt.sh unavailable');
    const certs = await res.json();

    if (!certs || certs.length === 0) {
      return NextResponse.json({ found: false });
    }

    // Take the most recent cert
    const latest = certs.sort(
      (a, b) => new Date(b.not_after) - new Date(a.not_after)
    )[0];

    const notAfter = new Date(latest.not_after);
    const now = new Date();
    const daysLeft = Math.ceil((notAfter - now) / (1000 * 60 * 60 * 24));

    // Parse issuer
    const issuerRaw = latest.issuer_name || '';
    const issuerMatch = issuerRaw.match(/O=([^,]+)/);
    const issuer = issuerMatch ? issuerMatch[1].replace(/\\/g, '') : issuerRaw;

    const grade = daysLeft > 60 ? 'A+' : daysLeft > 30 ? 'A' : daysLeft > 0 ? 'B' : 'F';

    return NextResponse.json({
      found: true,
      commonName: latest.common_name || domain,
      issuer,
      notBefore: latest.not_before,
      notAfter: latest.not_after,
      daysLeft,
      grade,
      serialNumber: latest.serial_number || '',
      certId: latest.id,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message, found: false }, { status: 500 });
  }
}
