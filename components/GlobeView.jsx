'use client';
import { useRef, useEffect, useState } from 'react';

export default function GlobeView({ coords, city, country, ip }) {
  const containerRef = useRef(null);
  const globeRef = useRef(null);
  const [GlobeComponent, setGlobeComponent] = useState(null);
  const [dims, setDims] = useState({ w: 800, h: 460 });

  // Lazy-load react-globe.gl (browser-only)
  useEffect(() => {
    import('react-globe.gl').then((mod) => setGlobeComponent(() => mod.default));
  }, []);

  // Measure container dimensions responsively
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => setDims({ w: el.offsetWidth, h: el.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fly to target coordinates when they change
  useEffect(() => {
    if (globeRef.current && coords?.[0] !== 0 && coords?.[0] != null) {
      globeRef.current.pointOfView({ lat: coords[0], lng: coords[1], altitude: 1.8 }, 2000);
    }
  }, [coords]);

  const hasTarget = coords?.[0] != null && coords[0] !== 0;

  const points = hasTarget
    ? [{ lat: coords[0], lng: coords[1], size: 0.5, color: '#00ff9d', label: `${city || ''}, ${country || ''}` }]
    : [];

  const rings = hasTarget
    ? [{ lat: coords[0], lng: coords[1], maxR: 4, propagationSpeed: 2, repeatPeriod: 900, color: '#00ff9d' }]
    : [];

  const arcs = hasTarget
    ? [{ startLat: 0, startLng: 0, endLat: coords[0], endLng: coords[1] }]
    : [];

  if (!GlobeComponent) {
    return (
      <div ref={containerRef} className="w-full h-full flex items-center justify-center bg-[#070c14]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-full border-2 border-[#00ff9d]/20 border-t-[#00ff9d] animate-spin" />
          <span className="text-[10px] font-mono text-[#00ff9d]/50 tracking-widest animate-pulse">LOADING_GLOBE...</span>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full h-full overflow-hidden">
      <GlobeComponent
        ref={globeRef}
        width={dims.w}
        height={dims.h}
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
        backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
        atmosphereColor="#00ff9d"
        atmosphereAltitude={0.2}
        pointsData={points}
        pointAltitude={0.02}
        pointColor="color"
        pointRadius="size"
        pointLabel="label"
        ringsData={rings}
        ringColor={() => (t) => `rgba(0,255,157,${1 - t})`}
        ringMaxRadius="maxR"
        ringPropagationSpeed="propagationSpeed"
        ringRepeatPeriod="repeatPeriod"
        arcsData={arcs}
        arcColor={() => '#00ff9d'}
        arcDashLength={0.8}
        arcDashGap={4}
        arcDashAnimateTime={1500}
        arcAltitude={0.25}
        enablePointerInteraction
      />
    </div>
  );
}
