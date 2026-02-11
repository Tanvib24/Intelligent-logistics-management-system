import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface DriverMapViewProps {
  origin?: {
    latitude: number;
    longitude: number;
    label?: string;
  };
  destination: {
    latitude: number;
    longitude: number;
  };
  shipmentId: string;
}

export const DriverMapView = ({ origin, destination, shipmentId }: DriverMapViewProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    try {
      // Default origin to Mumbai if not provided
      const startPoint = origin || {
        latitude: 19.0760,
        longitude: 72.8777,
        label: 'Pickup Location'
      };

      // Initialize map centered between origin and destination
      const centerLat = (startPoint.latitude + destination.latitude) / 2;
      const centerLng = (startPoint.longitude + destination.longitude) / 2;

      const map = L.map(mapRef.current).setView([centerLat, centerLng], 12);

      // Add OpenStreetMap tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      // Create custom icons
      const originIcon = L.divIcon({
        html: `
          <div style="background-color: #4CAF50; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
            </svg>
          </div>
        `,
        className: 'custom-origin-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
      });

      const destinationIcon = L.divIcon({
        html: `
          <div style="background-color: #FF9F1C; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 4px solid white; box-shadow: 0 4px 12px rgba(0,0,0,0.4); animation: pulse 2s infinite;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
            </svg>
          </div>
        `,
        className: 'custom-destination-marker',
        iconSize: [40, 40],
        iconAnchor: [20, 40],
      });

      // Add origin marker
      const originMarker = L.marker([startPoint.latitude, startPoint.longitude], {
        icon: originIcon,
      }).addTo(map);

      originMarker.bindPopup(`
        <div style="padding: 8px; min-width: 150px;">
          <strong style="color: #4CAF50; font-size: 14px;">📍 Origin</strong>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #666;">${startPoint.label || 'Pickup Location'}</p>
        </div>
      `);

      // Add destination marker
      const destMarker = L.marker([destination.latitude, destination.longitude], {
        icon: destinationIcon,
      }).addTo(map);

      destMarker.bindPopup(`
        <div style="padding: 8px; min-width: 150px;">
          <strong style="color: #FF9F1C; font-size: 14px;">🎯 Destination</strong>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #666;">Delivery Location</p>
        </div>
      `);

      // Draw a line between origin and destination
      const routeLine = L.polyline(
        [
          [startPoint.latitude, startPoint.longitude],
          [destination.latitude, destination.longitude],
        ],
        {
          color: '#FF9F1C',
          weight: 4,
          opacity: 0.7,
          dashArray: '10, 10',
        }
      ).addTo(map);

      // Fit map to show both markers
      const bounds = L.latLngBounds([
        [startPoint.latitude, startPoint.longitude],
        [destination.latitude, destination.longitude],
      ]);
      map.fitBounds(bounds, { padding: [50, 50] });

      mapInstanceRef.current = map;

      // Open destination popup by default
      setTimeout(() => {
        destMarker.openPopup();
      }, 500);

    } catch (error) {
      console.error('Failed to initialize map:', error);
      setMapError(true);
    }

    // Cleanup
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [origin, destination, shipmentId]);

  if (mapError) {
    return (
      <div className="w-full h-full bg-background-lighter relative border border-primary/20 flex items-center justify-center">
        <div className="text-center p-4">
          <p className="text-text font-semibold mb-2">Unable to load map</p>
          <p className="text-sm text-text-muted">
            Destination: {destination.latitude.toFixed(4)}, {destination.longitude.toFixed(4)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={mapRef} className="w-full h-full relative">
      <style>{`
        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.1);
          }
        }
        .custom-origin-marker, .custom-destination-marker {
          background: transparent !important;
          border: none !important;
        }
      `}</style>
    </div>
  );
};
