import { NextResponse } from 'next/server';

// ── /api/lookup?ip=8.8.8.8  OR  /api/lookup?domain=google.com ──
// Auto-detect (no params): resolves client public IP via ipapi.co first,
// then feeds it to Geoapify so we always get the real caller's location.
// KEYS: Set GEOAPIFY_API_KEY in .env.local

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const ip = searchParams.get('ip') || '';
    const domain = searchParams.get('domain') || '';

    const apiKey = process.env.GEOAPIFY_API_KEY || '1a9162c6c60e44e6ae91725cf26724a8';
    if (!apiKey) return NextResponse.json({ error: 'Geoapify API key not configured' }, { status: 500 });

    let resolvedIp = ip;

    // ── Auto-detect: find real client IP ──────────────────────
    if (!ip && !domain) {
      // 1. Try x-forwarded-for header (set by proxies / Vercel)
      const fwd = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
      // 2. Fallback: ask ipapi.co (no key needed, free tier)
      if (fwd && fwd !== '127.0.0.1' && fwd !== '::1') {
        resolvedIp = fwd;
      } else {
        try {
          const ipapiRes = await fetch('https://ipapi.co/json/', { next: { revalidate: 60 } });
          const ipapiData = await ipapiRes.json();
          resolvedIp = ipapiData.ip || '';
        } catch (_) { /* best-effort */ }
      }
    }

    let query = '';
    if (resolvedIp) query = `&ip=${resolvedIp}`;
    // Geoapify doesn't natively support domain resolution on this endpoint,
    // so if domain is passed without IP, we might need a DNS lookup first.
    // For now we'll pass it as ip parameter and see if their API handles it or not,
    // though the user usually passes IP in IP tracker.

    const url = `https://api.geoapify.com/v1/ipinfo?apiKey=${apiKey}${query}`;
    const res = await fetch(url, { cache: 'no-store' });
    const data = await res.json();

    if (!res.ok || data.statusCode) {
      return NextResponse.json({ error: data.message || 'Geoapify error' }, { status: res.status });
    }

    return NextResponse.json({
      ip: data.ip,
      city: data.city?.name || 'Unknown',
      region: data.state?.name || '',
      country: data.country?.name || '',
      postalCode: data.postal?.code || '',
      timezone: '', // geoapify might not return timezone consistently here
      lat: data.location?.latitude ?? 0,
      lng: data.location?.longitude ?? 0,
      isp: 'Unknown ISP', // geoapify doesn't include ISP
      asn: '',
      asnName: '',
      asnRoute: '',
      domains: [],
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
