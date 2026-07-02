import Constants from "expo-constants";

export interface GasStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distanceKm: number;
  pricePerLiter: number;
  currency: string;
  isCheapest: boolean;
  brand: string;
}

// Access the expoConfig directly (handles both bare React Native and Expo Go correctly)
const expoConfig: any = Constants.expoConfig || Constants.manifest2?.extra?.expoClient || Constants.manifest;
const GOOGLE_API_KEY = 
  expoConfig?.ios?.config?.googleMaps?.apiKey || 
  expoConfig?.android?.config?.googleMaps?.apiKey || 
  ""; // Fallback to empty if not found

function getBrandFromName(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("hp") || n.includes("hindustan petroleum")) return "HP";
  if (n.includes("bp") || n.includes("bharat petroleum") || n.includes("reliance")) return "BP";
  if (n.includes("indian oil") || n.includes("iocl")) return "Indian Oil";
  if (n.includes("shell")) return "Shell";
  if (n.includes("chevron")) return "Chevron";
  if (n.includes("mobil")) return "Mobil";
  return "Other";
}

function generateMockPrice(brand: string, basePrice: number): number {
  let variance = (Math.random() * 0.5) - 0.25; 
  const deterministicVariance = (brand.length % 5) * 0.05;
  return Number((basePrice + variance + deterministicVariance).toFixed(2));
}

// Haversine formula
export function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
  return R * c;
}

import * as Location from "expo-location";

export async function fetchNearbyStations(lat: number, lng: number): Promise<GasStation[]> {
  if (!GOOGLE_API_KEY) {
    console.warn("No Google API Key found. Returning mock stations.");
    return await mockStations(lat, lng);
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=5000&type=gas_station&key=${GOOGLE_API_KEY}`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.status !== "OK") {
      console.warn("Places API failed:", data.status, data.error_message);
      return await mockStations(lat, lng);
    }

    const stations: GasStation[] = data.results.slice(0, 10).map((place: any) => {
      const pLat = place.geometry.location.lat;
      const pLng = place.geometry.location.lng;
      const dist = getDistanceFromLatLonInKm(lat, lng, pLat, pLng);
      const brand = getBrandFromName(place.name);

      return {
        id: place.place_id,
        name: place.name,
        lat: pLat,
        lng: pLng,
        distanceKm: Number(dist.toFixed(1)),
        pricePerLiter: generateMockPrice(place.name, 104.5), // We'd need a real price API here
        currency: "₹", // Hardcoded fallback for now if Google API somehow worked
        isCheapest: false,
        brand,
      };
    });

    // Sort by price and mark the absolute cheapest
    stations.sort((a, b) => a.pricePerLiter - b.pricePerLiter);
    if (stations.length > 0) stations[0].isCheapest = true;

    // Finally sort by distance to show nearest ones first in the UI
    return stations.sort((a, b) => a.distanceKm - b.distanceKm);

  } catch (error) {
    console.error("Failed to fetch stations", error);
    return await mockStations(lat, lng);
  }
}

async function mockStations(lat: number, lng: number): Promise<GasStation[]> {
  let locationName = "Local Area";
  let countryCode = "IN";
  try {
    const geocode = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    locationName = geocode[0]?.city || geocode[0]?.district || geocode[0]?.name || "Local Area";
    countryCode = geocode[0]?.isoCountryCode || "IN";
  } catch (e) {
    console.warn("Reverse geocode failed for mock stations", e);
  }

  const isUS = countryCode === "US";
  const currency = isUS ? "$" : "₹";
  const basePrice = isUS ? 3.50 : 104.50; // $3.50/gallon or ₹104.50/L
  const brands = isUS ? ["Shell", "Chevron", "Mobil"] : ["HP", "BP", "Indian Oil"];

  // Generate pseudo-random jitters based on GPS coordinates so that as the user navigates,
  // the nearest stations' distances and prices actively shift!
  const jitter1 = ((lat * 10) % 1) + ((lng * 10) % 1); // 0.0 to 2.0
  const jitter2 = ((lat * 20) % 1) + ((lng * 20) % 1);
  const jitter3 = ((lat * 30) % 1) + ((lng * 30) % 1);

  const priceJitterMult = isUS ? 0.05 : 1.0; // Dollars shift by smaller amounts

  const stations: GasStation[] = [
    { 
      id: "1", name: `${brands[0]} · ${locationName}`, lat, lng, currency,
      distanceKm: Number((0.5 + jitter1).toFixed(1)), 
      pricePerLiter: Number((basePrice + (jitter1 * priceJitterMult)).toFixed(2)), 
      isCheapest: false, brand: brands[0] 
    },
    { 
      id: "2", name: `${brands[1]} · ${locationName} Highway`, lat, lng, currency,
      distanceKm: Number((1.5 + jitter2).toFixed(1)), 
      pricePerLiter: Number((basePrice + 0.1 + (jitter2 * priceJitterMult)).toFixed(2)), 
      isCheapest: false, brand: brands[1] 
    },
    { 
      id: "3", name: `${brands[2]} · ${locationName} Central`, lat, lng, currency,
      distanceKm: Number((2.0 + jitter3).toFixed(1)), 
      pricePerLiter: Number((basePrice + 0.2 + (jitter3 * priceJitterMult)).toFixed(2)), 
      isCheapest: false, brand: brands[2] 
    },
  ];

  stations.sort((a, b) => a.pricePerLiter - b.pricePerLiter);
  stations[0].isCheapest = true;
  return stations.sort((a, b) => a.distanceKm - b.distanceKm);
}
