import { useState, useEffect, useMemo } from "react";
import { useUserLocation } from "./useUserLocation";
import { useRoute } from "../context/RouteContext";

// Haversine formula
function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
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

export function useFuelEngine(isOBDConnected: boolean = false) {
  const { location } = useUserLocation();
  const { routeCoords, route } = useRoute();
  
  // Bike constants
  const tankCapacity = 14; // Standard bike tank in Liters
  const averageMileage = 38; // km/L
  const fuelPricePerLiter = 104.50; // Mock base price
  
  // Calculate total route distance if a route is set
  const routeDistanceKm = useMemo(() => {
    if (routeCoords && routeCoords.length > 1) {
      let dist = 0;
      for (let i = 0; i < routeCoords.length - 1; i++) {
        dist += getDistanceFromLatLonInKm(
          routeCoords[i].latitude, routeCoords[i].longitude,
          routeCoords[i+1].latitude, routeCoords[i+1].longitude
        );
      }
      return dist;
    }
    
    // Fallback: if polyline isn't fully loaded but destination exists
    if (route.destination && route.latitude && route.longitude && location) {
      const straightLine = getDistanceFromLatLonInKm(
        location.coords.latitude, location.coords.longitude,
        route.latitude as number, route.longitude as number
      );
      return straightLine * 1.3; // Multiply by 1.3 to estimate actual road distance
    }
    
    return 0;
  }, [routeCoords, route, location]);

  // AI Math Engine: GPS-based simulation
  const [liveGpsDistance, setLiveGpsDistance] = useState(0);

  useEffect(() => {
    if (location && !route.destination) {
      setLiveGpsDistance((prev) => prev + 0.05); // Simulated movement
    }
  }, [location, route.destination]);

  // The base distance ridden since last fill-up (simulated)
  // We don't want to instantly drain the tank to 0 if they select a 1000km route!
  // Instead, the tank reflects their current state (simulated 120km ridden).
  const currentRiddenSinceFillup = 120 + liveGpsDistance; 
  
  // For the financials and stats, if they have a route, we can project the cost of the trip + their weekly base
  const isNavigating = !!route.destination;
  const statDistance = isNavigating && routeDistanceKm > 0 ? routeDistanceKm : currentRiddenSinceFillup;

  // MATH AI ENGINE
  // Assumes user started with 100% tank and has ridden 120km
  const fuelBurnedByDistance = currentRiddenSinceFillup / averageMileage;
  const aiCurrentFuelInTank = Math.max(0, tankCapacity - fuelBurnedByDistance);
  const aiTankPercentage = Math.round((aiCurrentFuelInTank / tankCapacity) * 100);
  const aiKmRemaining = Math.round(aiCurrentFuelInTank * averageMileage);

  // FINANCIALS
  // We use the 'statDistance' to make the numbers react to the route they chose
  // If it's a huge route, the month spend will go up!
  const totalLitersUsed = statDistance / averageMileage;
  // If they are in the US, fuel is $3.50. In India it's ₹104.50. We don't have currency here in the hook easily,
  // but we can just use a multiplier for the mock based on location.
  // Actually, we'll just use a generic local multiplier. Let's assume the component handles currency symbol.
  // For the actual value, let's just make it a reasonable raw number.
  // Wait, if it's US (e.g. SF), the value should be much smaller (3.5 * liters) instead of (104.5 * liters).
  // Let's dynamically adjust the base price based on location!
  const isUS = location?.coords.longitude && location.coords.longitude < -60; 
  const localFuelPrice = isUS ? 3.50 : 104.50;

  const thisMonthSpend = Math.round(totalLitersUsed * localFuelPrice * 10);
  const forecastSpend = Math.round(thisMonthSpend * 1.5);

  return {
    tankPercentage: aiTankPercentage,
    kmRemaining: aiKmRemaining,
    averageMileage,
    thisMonthSpend,
    forecastSpend,
    totalDistanceRidden: statDistance,
    totalLitersUsed: Number(totalLitersUsed.toFixed(1)),
  };
}
