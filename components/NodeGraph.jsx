'use client';
import { useMemo, useState, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { GitBranch } from 'lucide-react';

// Dynamically loads react-flow on the client only
function FlowCanvas({ nodes, edges, nodeTypes }) {
  const [lib, setLib] = useState(null);

  useEffect(() => {
    import('reactflow').then((m) => setLib(m));
  }, []);

  if (!lib) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#00ff9d]/20 border-t-[#00ff9d] rounded-full animate-spin" />
      </div>
    );
  }

  const { default: RF, Background, Controls } = lib;
  return (
    <RF
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.3 }}
      proOptions={{ hideAttribution: true }}
      style={{ background: 'transparent' }}
    >
      <Background color="#1a2535" gap={24} size={1} />
      <Controls style={{ background: '#0e1621', border: '1px solid #1a2535', borderRadius: '8px' }} />
    </RF>
  );
}

// Neon cyber node card
function CyberNode({ data }) {
  const colorMap = {
    user: '#00ff9d',
    isp: '#00d4ff',
    target: '#f59e0b',
    domain: '#a855f7',
    asn: '#f97316',
  };
  const color = colorMap[data.type] || '#64748b';
  return (
    <div
      className="rounded-lg border px-3 py-2 font-mono text-[10px] min-w-[100px] text-center backdrop-blur-sm relative"
      style={{
        borderColor: `${color}50`,
        background: `${color}08`,
        color,
        boxShadow: `0 0 12px ${color}20`,
      }}
    >
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <div className="text-[8px] opacity-60 mb-0.5 tracking-widest">{data.type?.toUpperCase()}</div>
      <div className="font-bold truncate max-w-[120px]">{data.label}</div>
      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
    </div>
  );
}

const nodeTypes = { cyber: CyberNode };

export default function NodeGraph({ geoData, dnsData, shodanData }) {
  const { nodes, edges } = useMemo(() => {
    // Helper: node factory with explicit handle positions (fixes React Flow error #008)
    const mkNode = (id, x, y, label, type) => ({
      id, type: 'cyber',
      position: { x, y },
      sourcePosition: 'right',
      targetPosition: 'left',
      data: { label, type },
    });
    const mkEdge = (id, src, tgt, color, animated = false) => ({
      id, source: src, target: tgt,
      type: 'smoothstep',
      animated,
      style: { stroke: color, strokeWidth: 1 },
    });

    if (!geoData) {
      return {
        nodes: [
          mkNode('you', 200, 100, 'YOU',             'user'),
          mkNode('net', 400, 100, 'AWAITING TARGET', 'isp'),
        ],
        edges: [mkEdge('e-init', 'you', 'net', '#1a2535', true)],
      };
    }

    const n = [
      mkNode('you',    40,  120, 'YOU',                   'user'),
      mkNode('isp',    220, 120, geoData.isp || 'ISP',    'isp'),
      mkNode('target', 420, 120, geoData.ip,              'target'),
    ];
    const e = [
      mkEdge('e1', 'you', 'isp',    '#00ff9d60', true),
      mkEdge('e2', 'isp', 'target', '#00d4ff60', true),
    ];

    if (geoData.asnName) {
      n.push(mkNode('asn', 420, 30, `AS${geoData.asn}`, 'asn'));
      e.push(mkEdge('e-asn', 'target', 'asn', '#f9730060'));
    }

    (dnsData?.domains?.slice(0, 4) || []).forEach((d, i) => {
      const id = `domain-${i}`;
      n.push(mkNode(id, 620, 40 + i * 70,  d.name, 'domain'));
      e.push(mkEdge(`e-d${i}`, 'target', id, '#a855f760'));
    });

    (shodanData?.hostnames?.slice(0, 2) || []).forEach((h, i) => {
      const id = `host-${i}`;
      n.push(mkNode(id, 620, 330 + i * 60, h, 'domain'));
      e.push(mkEdge(`e-h${i}`, 'target', id, '#a855f740'));
    });

    return { nodes: n, edges: e };
  }, [geoData, dnsData, shodanData]);

  return (
    <div className="h-full flex flex-col bg-[#070c14] rounded-xl border border-[#1a2535] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#1a2535] flex items-center gap-2 flex-shrink-0">
        <GitBranch className="w-3.5 h-3.5 text-[#00ff9d]" />
        <span className="text-[10px] font-mono tracking-widest text-slate-400">NETWORK_SPIDERWEB</span>
        {geoData && (
          <span className="ml-auto text-[9px] text-slate-600 font-mono">
            {nodes.length} NODES · {edges.length} EDGES
          </span>
        )}
      </div>
      <div className="flex-1 relative min-h-0">
        <FlowCanvas nodes={nodes} edges={edges} nodeTypes={nodeTypes} />
      </div>
    </div>
  );
}
