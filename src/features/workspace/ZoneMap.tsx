import { useEffect, useRef, useState } from "react";
import API from "../../services/http";
import { message } from "../auth/session";

type Point = { lat: number; lng: number };
interface ZoneSummary {
  id: number;
  name: string;
  location: string;
  isActive: boolean;
  latitude: number | null;
  longitude: number | null;
  customers: number;
  activeMeters: number;
  monthlyConsumption: number;
  criticalAlerts: number;
}
interface Maps {
  Map: new (
    node: HTMLElement,
    options: { center: Point; zoom: number },
  ) => object;
  Marker: new (options: { map: object; position: Point; title: string }) => {
    addListener: (event: string, callback: () => void) => void;
  };
  InfoWindow: new () => {
    setContent: (value: HTMLElement) => void;
    open: (map: object, marker: object) => void;
  };
}
declare global {
  interface Window {
    google?: { maps: Maps };
  }
}

let loading: Promise<Maps> | undefined;
function loadMap(key: string) {
  loading ??= new Promise<Maps>((resolve, reject) => {
    const script = document.createElement("script");
    script.src =
      "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(key);
    script.onload = () =>
      window.google?.maps
        ? resolve(window.google.maps)
        : reject(new Error("Maps API unavailable."));
    script.onerror = () => {
      loading = undefined;
      reject(new Error("Google Maps could not load."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export default function ZoneMap() {
  const [zones, setZones] = useState<ZoneSummary[]>([]);
  const [error, setError] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const key = import.meta.env.VITE_GOOGLE_MAPS_KEY;

  useEffect(() => {
    const controller = new AbortController();
    API.get<ZoneSummary[]>("/map/zones", { signal: controller.signal })
      .then(({ data }) => setZones(data))
      .catch((cause) => {
        if (!controller.signal.aborted) setError(message(cause));
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!key || !ref.current || !zones.length) return;
    let cancelled = false;
    loadMap(key)
      .then((maps) => {
        if (cancelled || !ref.current) return;
        const map = new maps.Map(ref.current, {
          center: { lat: 28.6139, lng: 77.209 },
          zoom: 10,
        });
        const info = new maps.InfoWindow();
        for (const zone of zones) {
          if (zone.latitude === null || zone.longitude === null) continue;
          const marker = new maps.Marker({
            map,
            position: { lat: zone.latitude, lng: zone.longitude },
            title: zone.name,
          });
          marker.addListener("click", () => {
            const content = document.createElement("div");
            content.textContent =
              `${zone.name} · ${zone.customers} customers · ` +
              `${zone.activeMeters} active meters · ` +
              `${zone.monthlyConsumption.toFixed(1)} kWh this month · ` +
              `${zone.criticalAlerts} critical alerts`;
            info.setContent(content);
            info.open(map, marker);
          });
        }
      })
      .catch((cause) => {
        if (!cancelled) setError(message(cause));
      });
    return () => {
      cancelled = true;
    };
  }, [key, zones]);

  return (
    <section className="md-panel">
      <h2>Zone map</h2>
      {error && <p role="alert">{error}</p>}
      {!key ? (
        <p>Set VITE_GOOGLE_MAPS_KEY in .env to display the map.</p>
      ) : (
        <div ref={ref} style={{ height: 360 }} />
      )}
      {!zones.length && !error && <p>Loading zone summaries…</p>}
      {zones.length > 0 && (
        <div className="md-panel">
          <table>
            <thead>
              <tr>
                <th>Zone</th>
                <th>Customers</th>
                <th>Active meters</th>
                <th>Monthly kWh</th>
                <th>Critical alerts</th>
              </tr>
            </thead>
            <tbody>
              {zones.map((zone) => (
                <tr key={zone.id}>
                  <td>{zone.name}</td>
                  <td>{zone.customers}</td>
                  <td>{zone.activeMeters}</td>
                  <td>{zone.monthlyConsumption.toFixed(1)}</td>
                  <td>{zone.criticalAlerts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
