import { useMemo, useState, useEffect } from 'react';
import * as turf from '@turf/helpers';
import pointToLineDistance from '@turf/point-to-line-distance';
import distance from '@turf/distance';
import * as Location from 'expo-location';
import { useHazards } from '../context/HazardContext';
import { useRoute } from '../context/RouteContext';
import { Hazard } from '../services/hazardService';

export const useRouteHazards = (currentLat: number, currentLng: number) => {
  const { hazards, loading: hazardsLoading } = useHazards();
  const { route, routeCoords } = useRoute();
  const [simulatedIncidents, setSimulatedIncidents] = useState<Hazard[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);

  useEffect(() => {
    if (!routeCoords || routeCoords.length < 10 || !route.destination) {
      setSimulatedIncidents([]);
      return;
    }

    let active = true;
    setIsSimulating(true);

    async function generateIncidents() {
      // Pick 3 coordinates along the route coordinates
      // Incident 1: Gravel patch (Highway works) at 30% of the route
      // Incident 2: Water-logging (Mike) at 55% of the route
      // Incident 3: Accident zone (Cleared 30 min ago) at 80% of the route
      const idx1 = Math.min(Math.floor(routeCoords.length * 0.3), routeCoords.length - 1);
      const idx2 = Math.min(Math.floor(routeCoords.length * 0.55), routeCoords.length - 1);
      const idx3 = Math.min(Math.floor(routeCoords.length * 0.8), routeCoords.length - 1);

      const coord1 = routeCoords[idx1];
      const coord2 = routeCoords[idx2];
      const coord3 = routeCoords[idx3];

      if (!coord1 || !coord2 || !coord3) return;

      let name1 = "Highway segment";
      let name2 = "Expressway segment";
      let name3 = "Main road";

      const destLower = route.destination?.toLowerCase() || "";
      if (destLower.includes("las vegas")) {
        name1 = "Death Valley Bypass";
        name2 = "Mojave Link";
        name3 = "Las Vegas Strip";
      } else if (destLower.includes("dakor") || destLower.includes("valsad")) {
        name1 = "Surat highway";
        name2 = "Khopoli Link";
        name3 = "Vadodara expressway";
      } else if (destLower.includes("lonavala") || destLower.includes("pune") || destLower.includes("khopoli")) {
        name1 = "Lonavala ghats";
        name2 = "Khopoli bypass";
        name3 = "Pune Expressway";
      } else {
        // Run real reverse geocoding lookup
        try {
          const geo1 = await Location.reverseGeocodeAsync({
            latitude: coord1.latitude,
            longitude: coord1.longitude,
          });
          if (geo1 && geo1.length > 0) {
            name1 = geo1[0].street || geo1[0].city || geo1[0].name || "Highway segment";
          }
        } catch (e) {
          console.log("Failed geocoding incident 1", e);
        }

        try {
          const geo2 = await Location.reverseGeocodeAsync({
            latitude: coord2.latitude,
            longitude: coord2.longitude,
          });
          if (geo2 && geo2.length > 0) {
            name2 = geo2[0].street || geo2[0].city || geo2[0].name || "Expressway segment";
          }
        } catch (e) {
          console.log("Failed geocoding incident 2", e);
        }

        try {
          const geo3 = await Location.reverseGeocodeAsync({
            latitude: coord3.latitude,
            longitude: coord3.longitude,
          });
          if (geo3 && geo3.length > 0) {
            name3 = geo3[0].street || geo3[0].city || geo3[0].name || "Main road";
          }
        } catch (e) {
          console.log("Failed geocoding incident 3", e);
        }
      }

      if (!active) return;

      const incident1: Hazard = {
        id: "sim-incident-1",
        type: "Gravel patch",
        latitude: coord1.latitude,
        longitude: coord1.longitude,
        reportedBy: "Highway works",
        reportsCount: 0,
        createdAt: null,
        locationName: name1,
      };

      const incident2: Hazard = {
        id: "sim-incident-2",
        type: "Water-logging",
        latitude: coord2.latitude,
        longitude: coord2.longitude,
        reportedBy: "Mike",
        reportsCount: 2,
        createdAt: null,
        locationName: name2,
      };

      const incident3: Hazard = {
        id: "sim-incident-3",
        type: "Accident zone",
        latitude: coord3.latitude,
        longitude: coord3.longitude,
        reportedBy: "Cleared 30 min ago",
        reportsCount: 0,
        createdAt: null,
        locationName: name3,
      };

      if (active) {
        setSimulatedIncidents([incident1, incident2, incident3]);
        setIsSimulating(false);
      }
    }

    generateIncidents();

    return () => {
      active = false;
    };
  }, [routeCoords, route.destination]);

  const routeHazards = useMemo(() => {
    if (!routeCoords || routeCoords.length < 2) return [];

    // Create a turf LineString from route coordinates
    // Turf expects [longitude, latitude]
    const line = turf.lineString(routeCoords.map(c => [c.longitude, c.latitude]));

    // Filter real hazards from database that are on/near the route (within 50 meters)
    const realRouteHazards = hazards.filter(hazard => {
      const pt = turf.point([hazard.longitude, hazard.latitude]);
      const distToLine = pointToLineDistance(pt, line, { units: 'kilometers' });
      return distToLine < 0.05;
    });

    // If we have real hazards on the route, do NOT use simulated incidents
    const activeHazards = realRouteHazards.length > 0 ? realRouteHazards : simulatedIncidents;

    // Calculate distance from current location and format it
    const withDistances = activeHazards.map(hazard => {
      const currentPt = turf.point([currentLng, currentLat]);
      const hazardPt = turf.point([hazard.longitude, hazard.latitude]);
      const distKm = distance(currentPt, hazardPt, { units: 'kilometers' });
      
      let distStr = "";
      if (distKm < 1) {
        distStr = `${Math.round(distKm * 1000)}m`;
      } else {
        distStr = `${distKm.toFixed(1)}km`;
      }

      return {
        ...hazard,
        distanceKm: distKm,
        distStr,
      };
    });

    // Sort by closest to current location
    return withDistances.sort((a, b) => a.distanceKm - b.distanceKm);
  }, [hazards, simulatedIncidents, routeCoords, currentLat, currentLng]);

  return { hazards: routeHazards, loading: hazardsLoading || isSimulating };
};
