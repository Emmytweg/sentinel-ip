'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function ReverseLookup({ dnsData, geoData, sslData, shodanData }) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const domains = dnsData?.domains || [];

  const mockData = [
    { type: 'SHARED_HOSTING', host: 'alpha.sentinel.node.v4', ca: 'DIGICERT_GLOBAL_CA', status: 'VALID_SECURE' },
    { type: 'DOMAIN_LOOKUP', host: 'matrix-internal.io', ca: 'LETS_ENCRYPT', status: 'VALID_SECURE' },
    { type: 'SSL_PROTO_3', host: 'core.auth.secure', ca: 'GLOBAL_SIGN_NV', status: 'VALID_SECURE' },
    { type: 'NETWORK_CORE', host: 'ns1.sentinel.io', ca: 'SECTIGO_RSA', status: 'VALID_SECURE' },
    { type: 'API_GATEWAY', host: 'api.sentinel.cloud', ca: 'AMAZON_CA', status: 'VALID_SECURE' },
  ];

  // Map real data from SSL, Shodan, and Geoapify endpoints
  const realCa = sslData?.issuer 
    ? sslData.issuer.split(',')[0].split(' ')[0].toUpperCase().replace(/[^A-Z0-9_]/g, '') 
    : 'UNKNOWN_CA';
    
  const isSecure = sslData?.grade ? ['A+', 'A', 'B'].includes(sslData.grade) : true;
  const realStatus = isSecure ? 'VALID_SECURE' : 'VULNERABLE';

  const infraOrg = shodanData?.org?.toUpperCase()?.replace(/\s/g, '_') 
    || geoData?.isp?.toUpperCase()?.replace(/\s/g, '_') 
    || 'SHARED_HOSTING';

  const allItems = domains.length > 0 
    ? domains.map((d, i) => ({
        type: i === 0 ? 'PRIMARY_NODE' : infraOrg.slice(0, 20),
        host: d.name,
        ca: realCa,
        status: realStatus
      }))
    : mockData;

  const totalPages = Math.ceil(allItems.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = allItems.slice(startIndex, startIndex + itemsPerPage);

  const nextPage = () => setCurrentPage((p) => Math.min(p + 1, totalPages));
  const prevPage = () => setCurrentPage((p) => Math.max(p - 1, 1));

  return (
    <div className="bg-[#070c14] rounded-xl border border-[#1a2535] overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-[#1a2535] flex justify-between items-center">
        <span className="text-[10px] font-mono tracking-widest text-white font-bold">INFRASTRUCTURE_MAGAZINE_INDEX</span>
        
        {totalPages > 1 && (
          <div className="flex items-center gap-4">
            <span className="text-[10px] font-mono text-slate-500 uppercase">
              PAGE_{currentPage}_OF_{totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button 
                onClick={prevPage}
                disabled={currentPage === 1}
                className="p-1 border border-[#1a2535] rounded hover:bg-white/5 disabled:opacity-20 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-3 h-3 text-[#00ff9d]" />
              </button>
              <button 
                onClick={nextPage}
                disabled={currentPage === totalPages}
                className="p-1 border border-[#1a2535] rounded hover:bg-white/5 disabled:opacity-20 disabled:pointer-events-none transition-colors"
              >
                <ChevronRight className="w-3 h-3 text-[#00ff9d]" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 sm:p-6 flex flex-col gap-4">
        <div className="hidden sm:grid grid-cols-4 gap-x-4 mb-2">
          {['INDEX_TYPE', 'HOSTNAME_MAPPING', 'CERT_AUTHORITY', 'STATUS_REVAL'].map((h) => (
            <span key={h} className="text-[9px] text-slate-500 font-mono tracking-widest uppercase">{h}</span>
          ))}
        </div>
        
        <div className="flex flex-col gap-4 sm:gap-2 min-h-[300px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-4 sm:gap-2"
            >
              {currentItems.map((item, i) => (
                <div
                  key={item.host + i}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-y-2 sm:gap-x-4 items-center py-4 sm:py-3 border-b border-[#1a2535]/50 last:border-0"
                >
                  <div className="flex justify-between sm:block">
                    <span className="sm:hidden text-[9px] text-slate-500 font-mono uppercase">TYPE</span>
                    <span className="text-[11px] font-mono text-slate-300">
                      {item.type}
                    </span>
                  </div>

                  <div className="flex justify-between sm:block">
                    <span className="sm:hidden text-[9px] text-slate-500 font-mono uppercase">HOST</span>
                    <span className="text-[11px] font-mono text-[#00ff9d] truncate pr-4 max-w-[200px] sm:max-w-none text-right sm:text-left">
                      {item.host}
                    </span>
                  </div>

                  <div className="flex justify-between sm:block">
                    <span className="sm:hidden text-[9px] text-slate-500 font-mono uppercase">AUTH</span>
                    <span className="text-[11px] font-mono text-slate-300">
                      {item.ca}
                    </span>
                  </div>

                  <div className="flex justify-between items-center sm:block">
                    <span className="sm:hidden text-[9px] text-slate-500 font-mono uppercase">STATUS</span>
                    <div className="sm:text-left text-right">
                      <span className="text-[9px] font-mono text-[#00ff9d] border border-[#00ff9d]/30 bg-[#00ff9d]/5 px-2.5 py-1 rounded">
                        {item.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        {!geoData && domains.length === 0 && (
          <div className="flex-1 flex items-center justify-center py-8">
            <span className="text-[10px] text-slate-600 font-mono tracking-widest">AWAITING_TARGET...</span>
          </div>
        )}
      </div>
    </div>
  );
}
