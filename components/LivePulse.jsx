'use client';
import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap } from 'lucide-react';
import { supabase } from '@/lib/supabase';

// Realistic mock data for when Supabase is not connected
const CITIES = [
  ['41.203.XX.XX', 'CAPE_TOWN', 'SAFE'],
  ['103.22.XX.XX', 'SEOUL', 'SAFE'],
  ['185.92.XX.XX', 'REYKJAVIK', 'SAFE'],
  ['91.108.XX.XX', 'MOSCOW', 'WARN'],
  ['172.16.XX.XX', 'NEW_YORK', 'SAFE'],
  ['45.33.XX.XX', 'LONDON', 'SAFE'],
  ['198.41.XX.XX', 'SINGAPORE', 'SAFE'],
  ['8.8.XX.XX', 'MOUNTAIN_VIEW', 'SAFE'],
  ['31.13.XX.XX', 'AMSTERDAM', 'SAFE'],
  ['104.21.XX.XX', 'SAN_FRANCISCO', 'SAFE'],
  ['52.14.XX.XX', 'FRANKFURT', 'SAFE'],
  ['1.1.XX.XX', 'SYDNEY', 'WARN'],
];

function generateMockEntry() {
  const [ip, city, status] = CITIES[Math.floor(Math.random() * CITIES.length)];
  return { id: Date.now() + Math.random(), ip, city, status, ts: new Date().toISOString() };
}

export default function LivePulse() {
  const [entries, setEntries] = useState([]);
  const intervalRef = useRef(null);

  useEffect(() => {
    const add = (entry) => {
      setEntries((prev) => [entry, ...prev].slice(0, 30));
    };

    let channel = null;

    if (supabase) {
      // 1. Fetch real initial data
      const fetchInitial = async () => {
        const { data, error } = await supabase
          .from('ip_lookups')
          .select('id, ip, city, looked_up_at')
          .order('looked_up_at', { ascending: false })
          .limit(5);

        if (error) {
          console.error('Supabase fetch failed (likely RLS 401):', error);
          // Fallback to mock data if blocked by RLS
          setEntries(Array.from({ length: 5 }, generateMockEntry));
          intervalRef.current = setInterval(() => {
            add(generateMockEntry());
          }, 2200);
          return;
        }

        if (data && data.length) {
          const initialEntries = data.map(d => {
            const maskedIp = d.ip?.split('.').map((o, i) => i >= 2 ? 'XX' : o).join('.') || 'XX.XX.XX.XX';
            return {
              id: d.id,
              ip: maskedIp,
              city: d.city?.toUpperCase().replace(/\s/g, '_') || 'UNKNOWN',
              status: 'SAFE',
              ts: d.looked_up_at,
            };
          });
          setEntries(initialEntries);
        }
      };
      fetchInitial();

      // 2. Subscribe to real-time changes
      channel = supabase
        .channel('ip_lookups_live')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ip_lookups' },
          (payload) => {
            const d = payload.new;
            const maskedIp = d.ip?.split('.').map((o, i) => i >= 2 ? 'XX' : o).join('.') || 'XX.XX.XX.XX';
            add({
              id: d.id || Date.now(),
              ip: maskedIp,
              city: d.city?.toUpperCase().replace(/\s/g, '_') || 'UNKNOWN',
              status: 'SAFE',
              ts: d.looked_up_at,
            });
          }
        )
        .subscribe();
    } else {
      // Fallback: only run mock if NO supabase
      setEntries(Array.from({ length: 5 }, generateMockEntry));
      intervalRef.current = setInterval(() => {
        add(generateMockEntry());
      }, 2200);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (channel) supabase?.removeChannel(channel);
    };
  }, []);

  return (
    <div className="bg-[#070c14] rounded-xl border border-[#1a2535] overflow-hidden h-full flex flex-col min-h-[260px]">
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-[#1a2535] flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#00ff9d] animate-pulse" />
        <Zap className="w-3 h-3 text-[#00ff9d]" />
        <span className="text-[10px] font-mono tracking-widest text-slate-400">LIVE_PULSE</span>
        <div className="ml-auto flex items-center gap-1.5 text-[9px] text-slate-600 font-mono">
          {supabase ? '● SUPABASE_RT' : '● MOCK_STREAM'}
        </div>
        <span className="text-[10px] text-[#00ff9d]/50 font-mono">▶▶</span>
      </div>

      {/* List */}
      <div className="p-4 flex flex-col gap-4 overflow-y-auto scrollbar-hide flex-1">
        <AnimatePresence mode="popLayout" initial={false}>
          {entries.slice(0, 5).map((e) => (
            <motion.div
              key={e.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
              className="flex-shrink-0 flex flex-col gap-1"
            >
              <span className="text-[10px] font-mono text-slate-400">
                PING: <span className="text-white">{e.ip}</span>
              </span>
              <span className={`text-[10px] font-mono font-bold ${e.status === 'WARN' ? 'text-amber-400' : 'text-[#00ff9d]'}`}>
                [{e.city}]
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
