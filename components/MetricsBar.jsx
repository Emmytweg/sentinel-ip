'use client';
import { motion, AnimatePresence } from 'framer-motion';

const CARDS = [
  { id: 'ip', label: 'TARGET_IP', key: 'ip', accent: true },
  { id: 'city', label: 'CITY_ENDPOINT', key: 'cityStr' },
  { id: 'lga', label: 'DISTRICT_LGA', key: 'lga' },
  { id: 'suburb', label: 'LOCAL_ZONE', key: 'suburb' },
  { id: 'landmark', label: 'PROXIMITY_POI', key: 'landmark', cyan: true },
  { id: 'isp', label: 'NETWORK_ISP', key: 'isp' },
];

export default function MetricsBar({ geoData, threatData, loading }) {
  const values = geoData
    ? {
        ip: geoData.ip,
        cityStr: geoData.city || 'Unknown',
        lga: geoData.lga || '--',
        suburb: geoData.suburb || '--',
        landmark: geoData.landmark || '--',
        isp: threatData?.isp ? threatData.isp.toUpperCase().replace(/\s/g, '_').slice(0, 20) : '--',
      }
    : { ip: '192.168.1.1', cityStr: 'LONDON', lga: 'WESTMINSTER', suburb: 'SOHO', landmark: 'HQ_NODE', isp: 'SENTINEL_CORE' };

  return (
    <div className="bg-[#070c14] rounded-xl border border-[#1a2535] overflow-hidden h-full flex flex-col min-h-[260px]">
      <div className="px-4 sm:px-6 pt-5 pb-2 border-b border-[#1a2535]/50 mb-2">
        <span className="text-[10px] font-mono tracking-widest text-white font-bold">SYSTEM_PRIMARY_METRICS</span>
      </div>

      <div className="p-4 sm:p-6 pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-6 sm:gap-y-8 gap-x-4 flex-1">
        {CARDS.map(({ id, label, key, accent, cyan }, i) => (
          <motion.div
            key={id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="flex flex-col gap-1 sm:gap-2"
          >
            <div className="text-[9px] text-slate-500 font-mono tracking-widest uppercase">{label}</div>

            <AnimatePresence mode="wait">
              <motion.div
                key={values[key]}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className={`text-base sm:text-lg font-bold font-serif tracking-tight truncate ${
                  accent ? 'text-[#00ff9d]' : cyan ? 'text-[#00d4ff]' : 'text-white'
                }`}
              >
                {loading && !geoData ? (
                  <span className="animate-pulse text-slate-600 font-mono text-xs sm:text-sm">RESOLVING...</span>
                ) : (
                  values[key]
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
