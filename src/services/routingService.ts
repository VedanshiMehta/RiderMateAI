export interface Coordinate {
  latitude: number;
  longitude: number;
}

// Decode Google polyline
export function decodePolyline(t: string, e = 5): Coordinate[] {
  let n = 0, o = 0, a = 0, r = [], l = 0, i = 0, s = null, c = Math.pow(10, e || 5);
  for (; n < t.length; ) {
    s = null, l = 0, i = 0;
    do s = t.charCodeAt(n++) - 63, i |= (31 & s) << l, l += 5; while (s >= 32);
    o += 1 & i ? ~(i >> 1) : i >> 1;
    s = null, l = 0, i = 0;
    do s = t.charCodeAt(n++) - 63, i |= (31 & s) << l, l += 5; while (s >= 32);
    a += 1 & i ? ~(i >> 1) : i >> 1;
    r.push({ latitude: o / c, longitude: a / c });
  }
  return r;
}

export async function fetchGoogleRoute(
  startLat: number,
  startLng: number,
  destLat: number,
  destLng: number,
  apiKey: string | null
): Promise<Coordinate[] | null> {
  if (!apiKey) return null;

  try {
    const url = "https://routes.googleapis.com/directions/v2:computeRoutes";
    const body = {
      origin: {
        location: { latLng: { latitude: startLat, longitude: startLng } },
      },
      destination: {
        location: { latLng: { latitude: destLat, longitude: destLng } },
      },
      travelMode: "DRIVE",
    };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "routes.polyline.encodedPath",
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (data.error) {
      // Silently fall back to OSRM if Google Routes is blocked or fails
      // console.log("Google Routes API failed (falling back to OSRM):", data.error.message);
      return null;
    }

    const encodedPath = data.routes?.[0]?.polyline?.encodedPath;
    if (encodedPath) {
      return decodePolyline(encodedPath);
    }
  } catch (error) {
    // Silently fall back to OSRM
    // console.log("Google Routes API request failed (falling back to OSRM):", error);
  }
  return null;
}

export async function fetchOSRMRoute(
  startLat: number,
  startLng: number,
  destLat: number,
  destLng: number
): Promise<Coordinate[] | null> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${destLng},${destLat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.code === "Ok" && data.routes && data.routes.length > 0) {
      return data.routes[0].geometry.coordinates.map((c: number[]) => ({
        latitude: c[1],
        longitude: c[0],
      }));
    }
  } catch (error) {
    console.warn("OSRM Route API failed:", error);
  }
  return null;
}
