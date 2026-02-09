/**
 * LocationPicker Component
 * 
 * Interactive map for selecting locations by clicking
 * Supports both manual address input and map-based pinning
 */

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { geocodingService } from '../../services/geocoding.service';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

export interface LocationData {
  address: string;
  latitude: number;
  longitude: number;
}

interface LocationPickerProps {
  initialLocation?: LocationData;
  onLocationSelect: (location: LocationData) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  initialLocation,
  onLocationSelect,
  label = 'Select Location',
  placeholder = 'Enter address or click on map',
  className = '',
}) => {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [addressInput, setAddressInput] = useState(initialLocation?.address || '');
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(
    initialLocation || null
  );
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [mapVisible, setMapVisible] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapVisible || !mapContainerRef.current || mapRef.current) return;

    // Create map instance
    const map = L.map(mapContainerRef.current, {
      center: initialLocation
        ? [initialLocation.latitude, initialLocation.longitude]
        : [20.5937, 78.9629], // Center of India
      zoom: initialLocation ? 13 : 5,
      zoomControl: true,
    });

    // Add OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    // Add click handler for map
    map.on('click', async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      await handleMapClick(lat, lng);
    });

    mapRef.current = map;

    // Add initial marker if location exists
    if (initialLocation) {
      addMarker(initialLocation.latitude, initialLocation.longitude);
    }

    // Cleanup on unmount
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [mapVisible]);

  // Add or update marker on map
  const addMarker = (lat: number, lng: number) => {
    if (!mapRef.current) return;

    // Remove existing marker
    if (markerRef.current) {
      markerRef.current.remove();
    }

    // Create custom icon
    const icon = L.divIcon({
      className: 'custom-location-marker',
      html: `
        <div class="relative">
          <div class="bg-red-500 text-white rounded-full w-10 h-10 flex items-center justify-center shadow-lg border-2 border-white animate-bounce">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/>
            </svg>
          </div>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 40],
    });

    // Add new marker
    const marker = L.marker([lat, lng], { icon }).addTo(mapRef.current);
    markerRef.current = marker;

    // Center map on marker
    mapRef.current.setView([lat, lng], 13, { animate: true });
  };

  // Handle map click
  const handleMapClick = async (lat: number, lng: number) => {
    setIsGeocoding(true);

    try {
      // Reverse geocode to get address
      const result = await geocodingService.reverseGeocode(lat, lng);

      if (result) {
        const location: LocationData = {
          address: result.address,
          latitude: lat,
          longitude: lng,
        };

        setSelectedLocation(location);
        setAddressInput(result.address);
        addMarker(lat, lng);
        onLocationSelect(location);
      } else {
        // If reverse geocoding fails, still allow the location
        const location: LocationData = {
          address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
          latitude: lat,
          longitude: lng,
        };

        setSelectedLocation(location);
        setAddressInput(location.address);
        addMarker(lat, lng);
        onLocationSelect(location);
      }
    } catch (error) {
      console.error('Error processing map click:', error);
    } finally {
      setIsGeocoding(false);
    }
  };

  // Handle address search
  const handleAddressSearch = async () => {
    if (!addressInput.trim()) return;

    setIsGeocoding(true);

    try {
      const result = await geocodingService.geocodeAddress(addressInput);

      if (result) {
        const location: LocationData = {
          address: addressInput,
          latitude: result.latitude,
          longitude: result.longitude,
        };

        setSelectedLocation(location);
        addMarker(result.latitude, result.longitude);
        onLocationSelect(location);

        // Show map if hidden
        if (!mapVisible) {
          setMapVisible(true);
        }
      } else {
        alert('Address not found. Please try a different address or click on the map.');
      }
    } catch (error) {
      console.error('Error geocoding address:', error);
      alert('Failed to geocode address. Please try again.');
    } finally {
      setIsGeocoding(false);
    }
  };

  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>

      {/* Address Input */}
      <div className="flex gap-2 mb-3">
        <Input
          value={addressInput}
          onChange={(e) => setAddressInput(e.target.value)}
          placeholder={placeholder}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddressSearch();
            }
          }}
          disabled={isGeocoding}
        />
        <Button
          type="button"
          onClick={handleAddressSearch}
          disabled={isGeocoding || !addressInput.trim()}
          className="whitespace-nowrap"
        >
          {isGeocoding ? 'Searching...' : 'Search'}
        </Button>
      </div>

      {/* Toggle Map Button */}
      <Button
        type="button"
        variant="outline"
        onClick={() => setMapVisible(!mapVisible)}
        className="mb-3 w-full"
      >
        {mapVisible ? 'Hide Map' : 'Show Map to Pin Location'}
      </Button>

      {/* Map Container */}
      {mapVisible && (
        <div className="border border-gray-300 rounded-lg overflow-hidden">
          <div ref={mapContainerRef} className="h-96 w-full" />
          <div className="bg-gray-50 p-3 text-sm text-gray-600">
            <p className="font-medium mb-1">How to use:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Click anywhere on the map to select a location</li>
              <li>The address will be automatically filled</li>
              <li>You can also search for an address above</li>
            </ul>
          </div>
        </div>
      )}

      {/* Selected Location Display */}
      {selectedLocation && (
        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-sm font-medium text-green-900 mb-1">Selected Location:</p>
          <p className="text-sm text-green-800">{selectedLocation.address}</p>
          <p className="text-xs text-green-600 mt-1">
            Coordinates: {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)}
          </p>
        </div>
      )}
    </div>
  );
};
