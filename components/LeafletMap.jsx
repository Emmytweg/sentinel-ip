'use client';
import { useEffect, useRef } from 'react';

export default function LeafletMap({ coords, city, country, ip }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const init = async () => {
      const L = (await import('leaflet')).default;
      await import('leaflet/dist/leaflet.css');

      if (mapInstanceRef.current) return;

      const map = L.map(mapRef.current, {
        center: coords && coords[0] !== 0 ? coords : [20, 0],
        zoom: coords && coords[0] !== 0 ? 11 : 3,
        zoomControl: false,
        attributionControl: false,
      });

      // CartoDB Dark Matter tiles
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
      }).addTo(map);

      L.control.attribution({ prefix: '© CartoDB' }).addTo(map);

      // Custom neon marker
      const customIcon = L.divIcon({
        html: `
          <div style="position:relative;width:24px;height:24px;">
            <div style="position:absolute;inset:0;border-radius:50%;background:#00ff9d;opacity:0.15;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;transform:scale(2)"></div>
            <div style="position:absolute;inset:4px;border-radius:50%;background:#00ff9d;box-shadow:0 0 12px #00ff9d,0 0 24px #00ff9d44"></div>
          </div>`,
        className: '',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      if (coords && coords[0] !== 0) {
        markerRef.current = L.marker(coords, { icon: customIcon })
          .addTo(map)
          .bindPopup(`<div style="font-family:monospace;font-size:11px;color:#00ff9d;background:#0e1621;border:1px solid #1a2535;padding:8px;border-radius:6px">${ip}<br/>${city}, ${country}</div>`, {
            className: 'custom-popup',
          })
          .openPopup();
      }

      mapInstanceRef.current = map;
    };

    init();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update marker and view when coords change
  useEffect(() => {
    if (!mapInstanceRef.current || !coords || coords[0] === 0) return;

    const update = async () => {
      const L = (await import('leaflet')).default;
      const map = mapInstanceRef.current;

      map.flyTo(coords, 11, { duration: 1.5 });

      if (markerRef.current) {
        markerRef.current.setLatLng(coords);
      } else {
        const customIcon = L.divIcon({
          html: `<div style="position:relative;width:24px;height:24px;"><div style="position:absolute;inset:4px;border-radius:50%;background:#00ff9d;box-shadow:0 0 12px #00ff9d"></div></div>`,
          className: '',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
        markerRef.current = L.marker(coords, { icon: customIcon }).addTo(map);
      }

      markerRef.current
        .bindPopup(`<div style="font-family:monospace;font-size:11px;color:#00ff9d;background:#0e1621;border:1px solid #1a2535;padding:8px;border-radius:6px">${ip}<br/>${city}, ${country}</div>`)
        .openPopup();
    };

    update();
  }, [coords, ip, city, country]);

  return <div ref={mapRef} className="w-full h-full" style={{ minHeight: '100%' }} />;
}
