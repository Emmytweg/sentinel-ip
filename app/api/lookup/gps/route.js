import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const ip = searchParams.get('ip');

    if (!lat || !lng || !ip) {
      return NextResponse.json({ error: 'lat, lng, and ip params required' }, { status: 400 });
    }

    const geoapifyKey = process.env.GEOAPIFY_API_KEY || '1a9162c6c60e44e6ae91725cf26724a8';
    const googleKey = process.env.GOOGLE_MAPS_API_KEY;
    const openCageKey = process.env.OPENCAGE_API_KEY;

    // We will construct the final location string by merging best data sources
    let merged = {
      city: 'UNKNOWN',
      landmark: '--',
      suburb: '--',
      lga: '--',
      region: '',
      country: '',
      postalCode: '',
      timezone: ''
    };

    if (googleKey) {
      // ── GOOGLE MAPS GEOCODING ENGINE ──
      try {
        const gRes = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&result_type=premise|street_address|point_of_interest|neighborhood|sublocality|administrative_area_level_2|locality&key=${googleKey}`, { cache: 'no-store' });
        const gData = await gRes.json();

        if (gData.status === 'OK' && gData.results.length > 0) {
          const res = gData.results[0];
          const ac = res.address_components;
          const getComp = (types) => {
            const comp = ac.find(c => types.some(t => c.types.includes(t)));
            return comp ? comp.long_name.toUpperCase() : null;
          };

          merged.landmark = getComp(['point_of_interest', 'premise', 'establishment']) || '--';
          merged.suburb = getComp(['neighborhood', 'sublocality_level_1', 'sublocality']) || '--';
          merged.lga = getComp(['administrative_area_level_2']) || '--';
          merged.city = getComp(['locality', 'postal_town']) || 'UNKNOWN';
          merged.region = getComp(['administrative_area_level_1']) || '';
          merged.country = getComp(['country']) || '';
          merged.postalCode = getComp(['postal_code']) || '';

          if (merged.landmark === merged.suburb || merged.landmark === merged.city) merged.landmark = '--';

          return NextResponse.json({
            ip, lat: parseFloat(lat), lng: parseFloat(lng), isp: 'Unknown ISP', asn: '', asnName: '', asnRoute: '', domains: [], ...merged
          });
        }
      } catch (err) {
        console.error("Google Maps API failed", err);
      }
    }

    // ── SIMULTANEOUS GEOAPIFY + OPENCAGE ENGINES ──
    const fetches = [
      fetch(`https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lng}&apiKey=${geoapifyKey}`, { cache: 'no-store' }).then(r => r.json()),
    ];
    if (openCageKey) {
      fetches.push(
        fetch(`https://api.opencagedata.com/geocode/v1/json?q=${lat}+${lng}&key=${openCageKey}`, { cache: 'no-store' }).then(r => r.json())
      );
    }

    const results = await Promise.allSettled(fetches);
    const geoData = results[0].status === 'fulfilled' ? results[0].value : null;
    const ocData = results[1] && results[1].status === 'fulfilled' ? results[1].value : null;

    // 1. Extract Geoapify Data
    if (geoData && !geoData.statusCode) {
      const p = geoData.features?.[0]?.properties || {};
      merged.city = (p.city || p.town || 'Unknown').toUpperCase();
      merged.landmark = p.name ? p.name : (p.street || '--');
      merged.landmark = merged.landmark.toUpperCase();
      merged.suburb = p.suburb ? p.suburb.toUpperCase() : '--';
      const lga = p.county || p.state_district || p.district || p.municipality || '--';
      merged.lga = lga !== (p.city || p.town) ? lga.toUpperCase() : '--';
      merged.region = p.state || '';
      merged.country = p.country || '';
      merged.postalCode = p.postcode || '';
      merged.timezone = p.timezone?.name || '';
    }

    // 2. Overlay OpenCage Data (Higher Priority for Landmarks/Suburbs)
    if (ocData && ocData.status?.code === 200 && ocData.results?.length > 0) {
      const c = ocData.results[0].components;
      
      const ocLandmark = (c.university || c.hospital || c.building || c.commercial || c.amenity || c.road);
      if (ocLandmark) merged.landmark = ocLandmark.toUpperCase();
      
      const ocSuburb = (c.suburb || c.neighbourhood || c.residential);
      if (ocSuburb) merged.suburb = ocSuburb.toUpperCase();

      const ocLga = (c.state_district || c.county || c.city_district);
      if (ocLga) merged.lga = ocLga.toUpperCase();

      const ocCity = (c.city || c.town || c.village);
      if (ocCity && merged.city === 'UNKNOWN') merged.city = ocCity.toUpperCase();
      
      if (!merged.timezone) merged.timezone = ocData.results[0].annotations?.timezone?.name || '';
    }

    return NextResponse.json({
      ip, lat: parseFloat(lat), lng: parseFloat(lng),
      isp: 'Unknown ISP', asn: '', asnName: '', asnRoute: '', domains: [],
      ...merged
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
