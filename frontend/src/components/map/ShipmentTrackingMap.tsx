/**
 * ShipmentTrackingMap Component
 * 
 * Displays a map with:
 * - Origin warehouse marker
 * - Destination marker
 * - Live truck location
 * - Route polyline
 * - Geofence zones
 * 
 * Read-only visualization - no business logic
 */

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../../services/api';

interface ShipmentTrackingMapProps {
  shipmentId: string;
  className?: string;
}

interface ShipmentTrackingData {
  shipment: {
    id: string;
    status: string;
    origin: { latitude: number; longitude: number; name: string };
    destination: { latitude: number; longitude: number; address: string };
  };
  currentLocation?: {
    latitude: number;
    longitude: number;
    timestamp: string;
    speed?: number;
  };
  route?: Array<{ latitude: number; longitude: number }>;
  eta?: string;
  distanceRemaining?: number;
}

export const ShipmentTrackingMap: React.FC<ShipmentTrackingMapProps> = ({
  shipmentId,
  className = 'h-full w-full',
}) => {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const truckMarkerRef = useRef<L.Marker | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);

  const [trackingData, setTrackingData] = useState<ShipmentTrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [20.5937, 78.9629], // Center of India
      zoom: 5,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Fetch shipment tracking data
  useEffect(() => {
    const fetchTrackingData = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await api.get(`/shipments/${shipmentId}/tracking`);
        const data = response.data.data;

        setTrackingData(data);
      } catch (err: any) {
        console.error('Failed to fetch tracking data:', err);
        setError(err.response?.data?.message || 'Failed to load tracking data');
      } finally {
        setLoading(false);
      }
    };

    fetchTrackingData();

    // Poll for updates every 30 seconds
    const interval = setInterval(fetchTrackingData, 30000);

    return () => clearInterval(interval);
  }, [shipmentId]);

  // Render markers and route on map
  useEffect(() => {
    if (!mapRef.current || !trackingData) return;

    const map = mapRef.current;

    // Origin marker (warehouse)
    const originIcon = L.divIcon({
      className: 'custom-origin-marker',
      html: `
        <div class="bg-green-500 text-white rounded-lg w-10 h-10 flex items-center justify-center shadow-lg border-2 border-white">
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clip-rule="evenodd"/>
          </svg>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 40],
    });

    L.marker([trackingData.shipment.origin.latitude, trackingData.shipment.origin.longitude], {
      icon: originIcon,
    })
      .bindPopup(`<div class="p-2"><strong>Origin</strong><br/>${trackingData.shipment.origin.name}</div>`)
      .addTo(map);

    // Destination marker
    const destIcon = L.divIcon({
      className: 'custom-dest-marker',
      html: `
        <div class="bg-red-500 text-white rounded-full w-10 h-10 flex items-center justify-center shadow-lg border-2 border-white">
          <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/>
          </svg>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 40],
    });

    L.marker(
      [trackingData.shipment.destination.latitude, trackingData.shipment.destination.longitude],
      { icon: destIcon }
    )
      .bindPopup(
        `<div class="p-2"><strong>Destination</strong><br/>${trackingData.shipment.destination.address}</div>`
      )
      .addTo(map);

    // Route polyline
    if (trackingData.route && trackingData.route.length > 0) {
      if (routePolylineRef.current) {
        routePolylineRef.current.remove();
      }

      const routeCoords = trackingData.route.map(
        (point) => [point.latitude, point.longitude] as [number, number]
      );

      routePolylineRef.current = L.polyline(routeCoords, {
        color: '#3b82f6',
        weight: 4,
        opacity: 0.7,
      }).addTo(map);
    }

    // Truck marker (current location)
    if (trackingData.currentLocation) {
      if (truckMarkerRef.current) {
        truckMarkerRef.current.setLatLng([
          trackingData.currentLocation.latitude,
          trackingData.currentLocation.longitude,
        ]);
      } else {
        const truckIcon = L.divIcon({
          className: 'custom-truck-marker',
          html: `
            <div class="bg-blue-500 text-white rounded-full w-12 h-12 flex items-center justify-center shadow-lg border-2 border-white animate-pulse">
              <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"/>
                <path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1v-5a1 1 0 00-.293-.707l-2-2A1 1 0 0015 7h-1z"/>
              </svg>
            </div>
          `,
          iconSize: [48, 48],
          iconAnchor: [24, 24],
        });

        truckMarkerRef.current = L.marker(
          [trackingData.currentLocation.latitude, trackingData.currentLocation.longitude],
          { icon: truckIcon }
        ).addTo(map);
      }

      const popupContent = `
        <div class="p-2">
          <strong>Current Location</strong><br/>
          ${trackingData.currentLocation.speed !== undefined ? `Speed: ${trackingData.currentLocation.speed.toFixed(1)} km/h<br/>` : ''}
          Updated: ${new Date(trackingData.currentLocation.timestamp).toLocaleTimeString()}
        </div>
      `;
      truckMarkerRef.current.bindPopup(popupContent);
    }

    // Fit map bounds to show all markers
    const bounds = L.latLngBounds([
      [trackingData.shipment.origin.latitude, trackingData.shipment.origin.longitude],
      [trackingData.shipment.destination.latitude, trackingData.shipment.destination.longitude],
    ]);

    if (trackingData.currentLocation) {
      bounds.extend([
        trackingData.currentLocation.latitude,
        trackingData.currentLocation.longitude,
      ]);
    }

    map.fitBounds(bounds, { padding: [50, 50] });
  }, [trackingData]);

  if (loading) {
    return (
      <div className={`${className} flex items-center justify-center bg-gray-100`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading tracking data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${className} flex items-center justify-center bg-gray-100`}>
        <div className="text-center text-red-600">
          <p className="font-medium">Failed to load tracking data</p>
          <p className="text-sm mt-2">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div ref={mapContainerRef} className={className} />

      {/* Status overlay */}
      {trackingData && (
        <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-4 max-w-xs z-[1000]">
          <h3 className="font-semibold text-sm mb-2">Shipment Status</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-600">Status:</span>
              <span className="font-medium capitalize">{trackingData.shipment.status.replace('_', ' ')}</span>
            </div>
            {trackingData.eta && (
              <div className="flex justify-between">
                <span className="text-gray-600">ETA:</span>
                <span className="font-medium">{new Date(trackingData.eta).toLocaleString()}</span>
              </div>
            )}
            {trackingData.distanceRemaining !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Distance:</span>
                <span className="font-medium">{trackingData.distanceRemaining.toFixed(1)} km</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
