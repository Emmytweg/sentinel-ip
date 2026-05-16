'use client';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Map } from 'lucide-react';

// ── Dynamic imports — no SSR ──────────────────────────────────
const GlobView = dynamic(() => import('./GlobeView'), {
  ssr: false,
  loading: () => <GlobeLoader />,
});

const LeafMap = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => <GlobeLoader />,
});

function GlobeLoader() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-4">
      <div className="w-16 h-16 rounded-full border-2 border-[#00ff9d]/20 border-t-[#00ff9d] animate-spin" />
      <span className="text-xs text-[#00ff9d]/60 font-mono tracking-widest animate-pulse">
        INITIALIZING_RENDER...
      </span>
    </div>
  );
}

export default function MapCanvas({ coords, city, country, ip }) {
  const [mode, setMode] = useState('globe'); // 'globe' | 'map'

  return (
    <div className="relative flex flex-col w-full h-full min-h-0 rounded-xl overflow-hidden bg-[#070c14] border border-[#1a2535]">

      {/* Header (No absolute positioning) */}
      <div className="flex items-center justify-between px-6 pt-6 pb-2 z-20">
        <div className="flex flex-col gap-1">
          <div className="text-[10px] text-[#00ff9d] font-mono tracking-widest flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-[#00ff9d] rounded-sm"></span>
            ACTIVE_LINK: ESTABLISHED
          </div>
          <div className="text-2xl font-bold text-white tracking-tight font-serif mt-1">
            Intelligent_Vectoring
          </div>
        </div>

        {/* Mode toggle */}
        <div className="flex items-center gap-1 bg-[#0b0f13] border border-[#1a2535] rounded p-1">
          {[
            { val: 'globe', Icon: Globe, label: 'GLOBE' },
            { val: 'map', Icon: Map, label: 'MAP' },
          ].map(({ val, Icon, label }) => (
            <button
              key={val}
              onClick={() => setMode(val)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-mono tracking-widest transition-all duration-200 ${
                mode === val
                  ? 'bg-[#00ff9d]/10 text-[#00ff9d] border border-[#00ff9d]/30'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Map / Globe */}
      <AnimatePresence mode="wait">
        {mode === 'globe' ? (
          <motion.div
            key="globe"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            className="w-full h-full"
          >
            <GlobView coords={coords} city={city} country={country} ip={ip} />
          </motion.div>
        ) : (
          <motion.div
            key="map"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            className="w-full h-full"
          >
            <LeafMap coords={coords} city={city} country={country} ip={ip} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Coordinate overlay */}
      {coords && coords[0] !== 0 && (
        <div className="absolute bottom-4 right-4 z-20 text-right font-mono">
          <div className="text-[9px] text-slate-500 tracking-widest">GEO_LOCATION_LAT</div>
          <div className="text-sm text-[#00ff9d] font-bold">{Math.abs(coords[0]).toFixed(4)}° {coords[0] >= 0 ? 'N' : 'S'}</div>
          <div className="text-[9px] text-slate-500 tracking-widest mt-1">GEO_LOCATION_LONG</div>
          <div className="text-sm text-[#00ff9d] font-bold">{Math.abs(coords[1]).toFixed(4)}° {coords[1] >= 0 ? 'E' : 'W'}</div>
        </div>
      )}
    </div>
  );
}
