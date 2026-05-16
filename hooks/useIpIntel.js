'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';

const INITIAL_STATE = {
  currentIp: null,     // raw IP string
  geoData: null,       // GeoIPify response
  threatData: null,    // AbuseIPDB response
  shodanData: null,    // Shodan response
  dnsData: null,       // ViewDNS response
  sslData: null,       // SSL cert response
  coords: [20, 0],     // [lat, lng] for map center
  history: [],         // past search objects
  loading: false,
  loadingStages: {},   // { geo, threat, shodan, dns, ssl }
  error: null,
};

export function useIpIntel() {
  const [state, setState] = useState(INITIAL_STATE);
  const hasMounted = useRef(false);

  // ── Helpers ────────────────────────────────────────────────
  const setStage = (key, value) =>
    setState((s) => ({ ...s, loadingStages: { ...s.loadingStages, [key]: value } }));

  const updateState = (patch) => setState((s) => ({ ...s, ...patch }));

  // ── Core search ────────────────────────────────────────────
  const search = useCallback(async (query) => {
    updateState({ loading: true, error: null, loadingStages: {} });

    try {
      // Determine if it's an IP or domain
      const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(query.trim());
      const param = isIp ? `ip=${query.trim()}` : `domain=${query.trim()}`;

      // ── 1. GeoIPify lookup ──────────────────────────────
      setStage('geo', 'loading');
      const geoRes = await fetch(`/api/lookup?${param}`);
      const geoData = await geoRes.json();
      if (geoData.error) throw new Error(geoData.error);

      setStage('geo', 'done');
      updateState({
        geoData,
        currentIp: geoData.ip,
        coords: [geoData.lat, geoData.lng],
      });

      // ── 2-5. Parallel secondary lookups ─────────────────
      const ip = geoData.ip;
      const domainForSsl = isIp ? (geoData.domains?.[0] || '') : query.trim();

      const [threatData, shodanData, dnsData, sslData] = await Promise.allSettled([
        fetch(`/api/threat?ip=${ip}`).then((r) => r.json()),
        fetch(`/api/shodan?ip=${ip}`).then((r) => r.json()),
        fetch(`/api/viewdns?ip=${ip}`).then((r) => r.json()),
        domainForSsl
          ? fetch(`/api/ssl?domain=${domainForSsl}`).then((r) => r.json())
          : Promise.resolve(null),
      ]);

      const resolved = {
        threatData: threatData.status === 'fulfilled' ? threatData.value : null,
        shodanData: shodanData.status === 'fulfilled' ? shodanData.value : null,
        dnsData: dnsData.status === 'fulfilled' ? dnsData.value : null,
        sslData: sslData.status === 'fulfilled' ? sslData.value : null,
      };

      // ── 3. Persist to Supabase + broadcast ──────────────
      if (supabase) {
        try {
          await supabase.from('ip_lookups').insert({
            ip: geoData.ip,
            city: geoData.city,
            country: geoData.country,
            isp: geoData.isp,
            lat: geoData.lat,
            lng: geoData.lng,
          });
        } catch (_) { /* Non-critical */ }
      }

      // ── 4. Update history ────────────────────────────────
      const historyEntry = {
        id: Date.now(),
        query,
        ip: geoData.ip,
        city: geoData.city,
        country: geoData.country,
        timestamp: new Date().toISOString(),
      };

      setState((s) => ({
        ...s,
        ...resolved,
        loading: false,
        loadingStages: { geo: 'done', threat: 'done', shodan: 'done', dns: 'done', ssl: 'done' },
        history: [historyEntry, ...s.history].slice(0, 50),
      }));

      // Persist history to localStorage
      try {
        const existing = JSON.parse(localStorage.getItem('sentinel_history') || '[]');
        localStorage.setItem(
          'sentinel_history',
          JSON.stringify([historyEntry, ...existing].slice(0, 50))
        );
      } catch (_) {}

    } catch (err) {
      updateState({ loading: false, error: err.message });
    }
  }, []);

  // ── Auto-detect client IP on mount ─────────────────────────
  const autoDetect = useCallback(async () => {
    updateState({ loading: true, error: null });
    try {
      // 1. Fetch public IP directly from the client to avoid backend proxy masking/rate limits
      const ipRes = await fetch('https://api.ipify.org?format=json');
      const { ip } = await ipRes.json();
      if (!ip) throw new Error('Failed to resolve client IP');

      // 2. Feed it into our lookup engine
      const geoRes = await fetch(`/api/lookup?ip=${ip}`);
      const geoData = await geoRes.json();
      if (geoData.error) throw new Error(geoData.error);

      updateState({ geoData, currentIp: geoData.ip, coords: [geoData.lat, geoData.lng] });

      const [threatData, shodanData, dnsData] = await Promise.allSettled([
        fetch(`/api/threat?ip=${geoData.ip}`).then((r) => r.json()),
        fetch(`/api/shodan?ip=${geoData.ip}`).then((r) => r.json()),
        fetch(`/api/viewdns?ip=${geoData.ip}`).then((r) => r.json()),
      ]);

      setState((s) => ({
        ...s,
        loading: false,
        threatData: threatData.status === 'fulfilled' ? threatData.value : null,
        shodanData: shodanData.status === 'fulfilled' ? shodanData.value : null,
        dnsData: dnsData.status === 'fulfilled' ? dnsData.value : null,
      }));
    } catch (err) {
      updateState({ loading: false, error: err.message });
    }
  }, []);

  // ── Exact GPS Location (Locate Me) ─────────────────────────
  const locateDevice = useCallback(() => {
    updateState({ loading: true, error: null });

    if (!navigator.geolocation) {
      updateState({ loading: false, error: 'GPS not supported by your browser' });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;

          // 1. Get real IP
          const ipRes = await fetch('https://api.ipify.org?format=json');
          const { ip } = await ipRes.json();
          if (!ip) throw new Error('Failed to resolve client IP');

          // 2. Feed it into our new GPS lookup engine
          const geoRes = await fetch(`/api/lookup/gps?lat=${lat}&lng=${lng}&ip=${ip}`);
          const geoData = await geoRes.json();
          if (geoData.error) throw new Error(geoData.error);

          updateState({ geoData, currentIp: geoData.ip, coords: [geoData.lat, geoData.lng] });

          // 3. Fetch threat, shodan, dns
          const [threatData, shodanData, dnsData] = await Promise.allSettled([
            fetch(`/api/threat?ip=${geoData.ip}`).then((r) => r.json()),
            fetch(`/api/shodan?ip=${geoData.ip}`).then((r) => r.json()),
            fetch(`/api/viewdns?ip=${geoData.ip}`).then((r) => r.json()),
          ]);

          setState((s) => ({
            ...s,
            loading: false,
            threatData: threatData.status === 'fulfilled' ? threatData.value : null,
            shodanData: shodanData.status === 'fulfilled' ? shodanData.value : null,
            dnsData: dnsData.status === 'fulfilled' ? dnsData.value : null,
          }));
        } catch (err) {
          updateState({ loading: false, error: err.message });
        }
      },
      (err) => {
        updateState({ loading: false, error: err.message });
      },
      { enableHighAccuracy: true }
    );
  }, []);

  // ── Load history from localStorage on mount ────────────────
  useEffect(() => {
    if (hasMounted.current) return;
    hasMounted.current = true;
    try {
      const saved = JSON.parse(localStorage.getItem('sentinel_history') || '[]');
      if (saved.length) setState((s) => ({ ...s, history: saved }));
    } catch (_) {}
    autoDetect();
  }, [autoDetect]);

  return { ...state, search, autoDetect, locateDevice };
}
