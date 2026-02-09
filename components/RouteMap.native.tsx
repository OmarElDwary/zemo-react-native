import { StyleSheet, View, Text } from "react-native";
import Colors from "@/constants/colors";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";

interface Coords {
  lat: number;
  lng: number;
}

interface RouteStop {
  name: string;
  type: string;
  coords?: Coords;
}

interface RouteMapProps {
  stops: RouteStop[];
}

const markerColor = (type: string) => {
  if (type === "start") return Colors.success;
  if (type === "end") return Colors.primary;
  if (type === "rest") return Colors.accent;
  return Colors.warning;
};

export default function RouteMap({ stops }: RouteMapProps) {
  const mapMarkers = stops.filter((s) => s.coords);
  if (mapMarkers.length < 2) return null;

  const polylineCoords = mapMarkers.map((s) => ({
    latitude: s.coords!.lat,
    longitude: s.coords!.lng,
  }));

  const lats = mapMarkers.map((m) => m.coords!.lat);
  const lngs = mapMarkers.map((m) => m.coords!.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const initialRegion = {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: (maxLat - minLat) * 1.5 + 0.02,
    longitudeDelta: (maxLng - minLng) * 1.5 + 0.02,
  };

  return (
    <View style={styles.mapContainer}>
      <MapView
        provider={PROVIDER_DEFAULT}
        style={styles.map}
        initialRegion={initialRegion}
        scrollEnabled={false}
        zoomEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
      >
        {mapMarkers.map((stop, i) => (
          <Marker
            key={i}
            coordinate={{ latitude: stop.coords!.lat, longitude: stop.coords!.lng }}
            title={stop.name}
            description={
              stop.type === "start" ? "Pickup Hub" : stop.type === "end" ? "Drop-off Hub" : "Stop"
            }
            pinColor={markerColor(stop.type)}
          />
        ))}
        <Polyline
          coordinates={polylineCoords}
          strokeColor={Colors.primary}
          strokeWidth={3}
          lineDashPattern={[6, 4]}
        />
      </MapView>
      <View style={styles.mapLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.success }]} />
          <Text style={styles.legendText}>Pickup</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.warning }]} />
          <Text style={styles.legendText}>Stops</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
          <Text style={styles.legendText}>Drop-off</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: Colors.surface,
  },
  map: {
    width: "100%",
    height: 220,
  },
  mapLegend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
});
