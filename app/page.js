'use client';
import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import MapCanvas from '@/components/MapCanvas';
import ThreatIntel from '@/components/ThreatIntel';
import MetricsBar from '@/components/MetricsBar';
import ReverseLookup from '@/components/ReverseLookup';
import LivePulse from '@/components/LivePulse';
import { useIpIntel } from '@/hooks/useIpIntel';
import { motion } from 'framer-motion';
import { Search, ChevronRight, Loader2, Navigation } from 'lucide-react';
import 'reactflow/dist/style.css';

export default function Dashboard() {
  const intel = useIpIntel();
  const {
    geoData, threatData, shodanData, dnsData, sslData,
    coords, loading, error, search, locateDevice
  } = intel;

  const [query, setQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    search(query.trim());
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-4 sm:gap-6">

        {/* ── Search Bar ── */}
        <div className="flex justify-center w-full mb-2">
          <form onSubmit={handleSearch} className="w-full max-w-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 bg-[#0b0f13] p-2 sm:p-1 border border-[#1a2535] rounded sm:pl-4">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ENTER TARGET IP OR HOSTNAME..."
              className="flex-1 bg-transparent text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none font-mono tracking-wider h-10 px-2 sm:px-0"
            />
            <div className="flex gap-2 h-10">
              <button
                type="button"
                onClick={locateDevice}
                disabled={loading}
                title="Locate Exact GPS Coordinate"
                className="flex-1 sm:flex-none px-4 bg-[#00ff9d]/10 border border-[#00ff9d]/30 text-[#00ff9d] rounded hover:bg-[#00ff9d]/20 transition-all disabled:opacity-50 flex items-center justify-center"
              >
                <Navigation className="w-4 h-4" />
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-[2] sm:flex-none px-6 bg-[#00ff9d]/10 border border-[#00ff9d]/30 text-[#00ff9d] text-[10px] rounded hover:bg-[#00ff9d]/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2 tracking-[0.2em] font-mono"
              >
                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                TRACE
              </button>
            </div>
          </form>
        </div>

        {/* Error banner */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-4 py-3 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-400 font-mono"
          >
            ⚠ {error}
          </motion.div>
        )}

        {/* ── ROW 1: Map Canvas ── */}
        <div className="w-full h-[300px] sm:h-[400px] lg:h-[500px]">
          <MapCanvas
            coords={coords}
            ip={geoData?.ip}
            city={geoData?.city}
            country={geoData?.country}
          />
        </div>

        {/* ── ROW 2: Metrics (2/4) | Threat Intel (1/4) | Live Pulse (1/4) ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="md:col-span-2 lg:col-span-2">
            <MetricsBar geoData={geoData} threatData={threatData} loading={loading} />
          </div>
          <div className="md:col-span-1 lg:col-span-1">
            <ThreatIntel
              threatData={threatData}
              shodanData={shodanData}
              geoData={geoData}
            />
          </div>
          <div className="md:col-span-1 lg:col-span-1">
            <LivePulse />
          </div>
        </div>

        {/* ── ROW 3: Infrastructure / Reverse Lookup ── */}
        <div className="w-full">
          <ReverseLookup
            dnsData={dnsData}
            sslData={sslData}
            geoData={geoData}
            shodanData={shodanData}
          />
        </div>

        {/* Footer */}
        <div className="text-center py-8">
          <div className="text-[10px] font-mono tracking-[0.3em] text-slate-700">
            S Y S T E M _ V E R S I O N _ V _ 2 . 0 . 4
          </div>
          <div className="text-[10px] font-mono text-slate-700 mt-1 italic">
            "Secure by Intent, Intelligent by Design"
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
}
