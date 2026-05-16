import { NextResponse } from 'next/server';

// ── /api/macvendor?mac=00:1A:2B:3C:4D:5E ──
// Uses MacVendors public API to identify device manufacturer.
// No key required — public API.

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const mac = searchParams.get('mac');
    if (!mac) return NextResponse.json({ error: 'mac param required' }, { status: 400 });

    const res = await fetch(`https://api.macvendors.com/${encodeURIComponent(mac)}`, {
      next: { revalidate: 86400 },
    });

    if (res.status === 404) {
      return NextResponse.json({ vendor: 'Unknown Vendor' });
    }
    if (!res.ok) throw new Error(`MacVendors error: ${res.status}`);

    const vendor = await res.text();
    return NextResponse.json({ vendor: vendor.trim() });
  } catch (err) {
    return NextResponse.json({ vendor: 'Unknown Vendor', error: err.message });
  }
}
