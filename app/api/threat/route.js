import { NextResponse } from 'next/server';

// ── /api/threat?ip=8.8.8.8 ──
// Uses AbuseIPDB to return threat score, abuse reports, usage type.
// KEYS: Set ABUSEIPDB_API_KEY in .env.local

const MOCK_THREAT = {
  abuseScore: 12,
  totalReports: 3,
  usageType: 'Data Center/Web Hosting/Transit',
  isp: 'Google LLC',
  domain: 'google.com',
  isWhitelisted: true,
  countryCode: 'US',
  isMock: true,
};

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const ip = searchParams.get('ip');
    if (!ip) return NextResponse.json({ error: 'ip param required' }, { status: 400 });

    const apiKey = process.env.ABUSEIPDB_API_KEY;
    const proxyKey = process.env.PROXYCHECK_API_KEY;
    const ipqsKey = process.env.IPQS_API_KEY;

    if (!apiKey || apiKey === 'YOUR_ABUSEIPDB_KEY_HERE') {
      return NextResponse.json({ ...MOCK_THREAT, isMock: true });
    }

    const proxyUrl = proxyKey 
      ? `https://proxycheck.io/v2/${ip}?vpn=1&asn=1&risk=1&key=${proxyKey}`
      : `https://proxycheck.io/v2/${ip}?vpn=1&asn=1&risk=1`;

    const fetches = [
      fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${ip}&maxAgeInDays=90&verbose`, {
        headers: { Key: apiKey, Accept: 'application/json' },
        next: { revalidate: 600 }
      }).then(r => r.json()),
      fetch(proxyUrl, {
        next: { revalidate: 600 }
      }).then(r => r.json())
    ];

    if (ipqsKey) {
      fetches.push(
        fetch(`https://www.ipqualityscore.com/api/json/ip/${ipqsKey}/${ip}?strictness=1&lighter_penalties=false`, {
          next: { revalidate: 600 }
        }).then(r => r.json())
      );
    }

    const results = await Promise.allSettled(fetches);
    const abuseRes = results[0];
    const proxyRes = results[1];
    const ipqsRes = results[2];

    let abuseScore = 0;
    let totalReports = 0;
    let usageType = 'UNKNOWN_USAGE';
    let isp = '';
    let domain = '';

    // 1. AbuseIPDB (Hacking Intelligence)
    if (abuseRes.status === 'fulfilled' && abuseRes.value) {
      const json = abuseRes.value;
      if (json.errors && json.errors.length > 0) {
        console.error("AbuseIPDB Error:", json.errors[0].detail);
      } else {
        const d = json.data || {};
        abuseScore = d.abuseConfidenceScore ?? 0;
        totalReports = d.totalReports ?? 0;
        usageType = d.usageType || 'UNKNOWN_USAGE';
        isp = d.isp || '';
        domain = d.domain || '';
      }
    }

    let proxyRisk = 0;
    let isProxy = false;
    let proxyType = '';

    // 2. ProxyCheck (Fraud/VPN Intelligence)
    if (proxyRes.status === 'fulfilled' && proxyRes.value) {
      const pData = proxyRes.value[ip];
      if (pData) {
        proxyRisk = pData.risk ?? 0;
        isProxy = pData.proxy === 'yes';
        if (isProxy) proxyType = pData.type || 'PROXY_OR_VPN';
        
        if (usageType === 'UNKNOWN_USAGE' && pData.type) {
          usageType = pData.type;
        }
      }
    }

    // 3. IPQualityScore (Aggressive Fraud Intelligence)
    let ipqsRisk = 0;
    if (ipqsRes && ipqsRes.status === 'fulfilled' && ipqsRes.value) {
      const d = ipqsRes.value;
      if (d.success) {
        ipqsRisk = d.fraud_score ?? 0;
        
        if (d.proxy || d.vpn || d.tor) {
          isProxy = true;
          proxyType = d.tor ? 'TOR_NODE' : d.vpn ? 'VPN_TUNNEL' : 'PROXY';
        }

        if (usageType === 'UNKNOWN_USAGE' && d.connection_type) {
          usageType = d.connection_type;
        }
      }
    }

    // Blend the scores: violently take the absolute highest indicator of threat
    const finalScore = Math.max(abuseScore, proxyRisk, ipqsRisk);

    return NextResponse.json({
      abuseScore: finalScore,
      rawAbuseScore: abuseScore,
      proxyRisk: Math.max(proxyRisk, ipqsRisk),
      isProxy: isProxy,
      proxyType: proxyType,
      totalReports: totalReports,
      usageType: usageType,
      isp: isp,
      domain: domain,
      isMock: false,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
