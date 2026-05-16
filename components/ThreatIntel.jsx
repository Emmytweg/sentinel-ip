'use client';
import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, CheckCircle, XCircle, Server, Wifi } from 'lucide-react';

function ThreatGauge({ score, error }) {
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const isErr = error || score === 'ERR';
  const clampedScore = isErr ? 0 : Math.min(100, Math.max(0, score || 0));
  const offset = circ - (clampedScore / 100) * circ;

  const color = isErr ? '#ef4444' : clampedScore < 25 ? '#00ff9d' : clampedScore < 50 ? '#f59e0b' : clampedScore < 75 ? '#f97316' : '#ef4444';
  const label = isErr ? 'API_ERR' : clampedScore < 25 ? 'LOW' : clampedScore < 50 ? 'MEDIUM' : clampedScore < 75 ? 'HIGH' : 'CRITICAL';

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <svg width="130" height="130" className="-rotate-90">
          <circle cx="65" cy="65" r={radius} fill="none" stroke="#1a2535" strokeWidth="8" />
          <motion.circle
            cx="65" cy="65" r={radius} fill="none"
            stroke={color} strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 8px ${color})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center rotate-0">
          <motion.span
            className="text-2xl font-bold font-mono"
            style={{ color }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            key={isErr ? 'ERR' : clampedScore}
          >
            {isErr ? 'ERR' : clampedScore}
          </motion.span>
          <span className="text-[9px] text-slate-500 tracking-widest">SCORE</span>
        </div>
      </div>
      <span className="text-xs font-mono tracking-widest px-3 py-1 rounded border" style={{ color, borderColor: `${color}40`, background: `${color}10` }}>
        {label}
      </span>
    </div>
  );
}

export default function ThreatIntel({ threatData, shodanData }) {
  const isErr = !!threatData?.error;
  const score = isErr ? 'ERR' : (threatData?.abuseScore ?? 0);
  
  const ports = shodanData?.ports || [];
  const usage = isErr ? threatData.error : (threatData?.usageType || 'UNKNOWN_USAGE');
  const isProxy = threatData?.isProxy;
  const proxyType = threatData?.proxyType;

  return (
    <div className="bg-[#070c14] rounded-xl border border-[#1a2535] overflow-hidden h-full flex flex-col min-h-[260px]">
      <div className="px-6 pt-5 pb-2 flex justify-between items-center">
        <span className="text-[10px] font-mono tracking-widest text-white font-bold">THREAT_INTEL_INDEX</span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6 pb-8">
        <ThreatGauge score={score} error={isErr} />

        {/* Usage Type & Proxy Warning */}
        <div className="mt-4 flex flex-col items-center gap-1">
          <div className="text-[9px] text-[#00ff9d] font-mono tracking-widest uppercase opacity-80 text-center px-4">
            {usage}
          </div>
          
          {isProxy && (
            <div className="text-[9px] text-[#ef4444] font-mono tracking-widest uppercase font-bold animate-pulse px-3 py-0.5 border border-[#ef4444]/30 bg-[#ef4444]/10 rounded mt-1">
              {proxyType} DETECTED
            </div>
          )}
        </div>

        {/* Port indicators */}
        <div className="flex items-center justify-center flex-wrap gap-6 mt-4 min-h-[24px]">
          {ports.length > 0 ? (
            ports.slice(0, 4).map((port, i) => (
              <div key={port} className="flex flex-col items-center gap-1">
                <span className={`w-1.5 h-1.5 ${score > 50 ? 'bg-[#ef4444]' : 'bg-[#00ff9d]'}`} />
                <span className="text-[8px] text-slate-500 font-mono">PORT_{port}</span>
              </div>
            ))
          ) : (
             <div className="flex flex-col items-center gap-1">
                <span className="w-1.5 h-1.5 bg-[#f59e0b]" />
                <span className="text-[8px] text-slate-500 font-mono">NO_OPEN_PORTS</span>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
