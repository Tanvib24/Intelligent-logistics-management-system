/**
 * Geocoding Service
 * 
 * Provides address ↔ lat/lng conversion using OpenStreetMap Nominatim API
 * This is a free service with usage limits - for production, consider using Google Maps or Mapbox
 */

export interface GeocodingResult {
  address: string;
  latitude: number;
  longitude: number;
  displayName: string;
}

export interface ReverseGeocodingResult {
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  displayName: string;
}

class GeocodingService {
  private readonly baseUrl = 'https://nominatim.openstreetmap.org';
  private readonly userAgent = 'MSME-Smart-Logistics/1.0';
  private lastRequestTime = 0;
  private readonly minRequestInterval = 1000; // 1 second between requests (Nominatim policy)

  /**
   * Rate limiting to respect Nominatim usage policy
   */
  private async rateLimit(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.minRequestInterval) {
      await new Promise(resolve => 
        setTimeout(resolve, this.minRequestInterval - timeSinceLastRequest)
      );
    }
    
    this.lastRequestTime = Date.now();
  }

  /**
   * Forward geocoding: Convert address to lat/lng
   */
  async geocodeAddress(address: string): Promise<GeocodingResult | null> {
    try {
      await this.rateLimit();

      const url = `${this.baseUrl}/search?` +
        new URLSearchParams({
          q: address,
          format: 'json',
          limit: '1',
          addressdetails: '1',
        });

      console.log('Geocoding request:', url);

      const response = await fetch(url, {
        headers: {
          'User-Agent': this.userAgent,
        },
        mode: 'cors',
      });

      if (!response.ok) {
        console.error('Geocoding HTTP error:', response.status, response.statusText);
        throw new Error(`Geocoding request failed: ${response.status}`);
      }

      const data = await response.json();

      if (!data || data.length === 0) {
        console.warn('No geocoding results found for:', address);
        return null;
      }

      const result = data[0];
      console.log('Geocoding success:', result);
      
      return {
        address,
        latitude: parseFloat(result.lat),
        longitude: parseFloat(result.lon),
        displayName: result.display_name,
      };
    } catch (error) {
      console.error('Geocoding error:', error);
      
      // Provide helpful error message
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.error('Network error: Unable to reach geocoding service. Check your internet connection.');
      }
      
      return null;
    }
  }

  /**
   * Reverse geocoding: Convert lat/lng to address
   */
  async reverseGeocode(
    latitude: number,
    longitude: number
  ): Promise<ReverseGeocodingResult | null> {
    try {
      await this.rateLimit();

      const url = `${this.baseUrl}/reverse?` +
        new URLSearchParams({
          lat: latitude.toString(),
          lon: longitude.toString(),
          format: 'json',
          addressdetails: '1',
        });

      console.log('Reverse geocoding request:', url);

      const response = await fetch(url, {
        headers: {
          'User-Agent': this.userAgent,
        },
        mode: 'cors',
      });

      if (!response.ok) {
        console.error('Reverse geocoding HTTP error:', response.status, response.statusText);
        throw new Error(`Reverse geocoding request failed: ${response.status}`);
      }

      const data = await response.json();

      if (!data || !data.address) {
        console.warn('No reverse geocoding results found for:', latitude, longitude);
        return null;
      }

      const addr = data.address;
      console.log('Reverse geocoding success:', addr);
      
      // Build a formatted address string
      const parts = [];
      if (addr.road) parts.push(addr.road);
      if (addr.suburb) parts.push(addr.suburb);
      if (addr.city || addr.town || addr.village) {
        parts.push(addr.city || addr.town || addr.village);
      }
      
      return {
        address: parts.join(', ') || data.display_name,
        city: addr.city || addr.town || addr.village || '',
        state: addr.state || '',
        country: addr.country || '',
        postalCode: addr.postcode || '',
        displayName: data.display_name,
      };
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      
      // Provide helpful error message
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.error('Network error: Unable to reach geocoding service. Check your internet connection.');
      }
      
      return null;
    }
  }

  /**
   * Validate coordinates
   */
  isValidCoordinates(latitude: number, longitude: number): boolean {
    return (
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    );
  }
}

export const geocodingService = new GeocodingService();
