import Constants from "expo-constants";
import { getDistanceFromLatLonInKm } from "./gasStationService";

export interface PlaceResult {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distanceKm: number;
  type: string;
}

const expoConfig: any = Constants.expoConfig || Constants.manifest2?.extra?.expoClient || Constants.manifest;
const GOOGLE_API_KEY = 
  expoConfig?.ios?.config?.googleMaps?.apiKey || 
  expoConfig?.android?.config?.googleMaps?.apiKey || 
  ""; 

export async function fetchNearbyPlaces(lat: number, lng: number, type: string = "cafe"): Promise<PlaceResult[]> {
  if (!GOOGLE_API_KEY) {
    console.warn("No Google API Key found. Returning mock places.");
    return [
      { id: "1", name: "Cafe Mocha", lat: lat + 0.01, lng: lng + 0.01, distanceKm: 4.0, type },
      { id: "2", name: "HP Petrol Stop", lat: lat + 0.02, lng: lng + 0.01, distanceKm: 7.0, type: "gas_station" },
      { id: "3", name: "Highway Rest Area", lat: lat + 0.03, lng: lng - 0.01, distanceKm: 12.5, type: "rest_area" }
    ];
  }

  try {
    const radius = 10000; // 10km
    // Search for food, cafe, and petrol pumps using keyword search
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radius}&keyword=hotel+food|cafe|petrol+pump&key=${GOOGLE_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.status === "REQUEST_DENIED" || data.error_message) {
      console.warn("Places API failed: " + data.status + " " + (data.error_message || ""));
      return [
        { id: "1", name: "Cafe Mocha", lat: lat + 0.01, lng: lng + 0.01, distanceKm: 4.0, type },
        { id: "2", name: "HP Petrol Stop", lat: lat + 0.02, lng: lng + 0.01, distanceKm: 7.0, type: "gas_station" },
        { id: "3", name: "Highway Rest Area", lat: lat + 0.03, lng: lng - 0.01, distanceKm: 12.5, type: "rest_area" }
      ];
    }
    
    if (data.results && data.results.length > 0) {
      return data.results.slice(0, 3).map((place: any) => {
        const placeLat = place.geometry.location.lat;
        const placeLng = place.geometry.location.lng;
        const dist = getDistanceFromLatLonInKm(lat, lng, placeLat, placeLng);
        const actualType = (place.types && place.types.length > 0) ? place.types[0] : type;
        return {
          id: place.place_id,
          name: place.name,
          lat: placeLat,
          lng: placeLng,
          distanceKm: Number(dist.toFixed(1)),
          type: actualType
        };
      }).sort((a: PlaceResult, b: PlaceResult) => a.distanceKm - b.distanceKm);
    }
    return [];
  } catch (error) {
    console.error("Places API Error", error);
    return [
      { id: "1", name: "Cafe Mocha", lat: lat + 0.01, lng: lng + 0.01, distanceKm: 4.0, type },
    ];
  }
}
