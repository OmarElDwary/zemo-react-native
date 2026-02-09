import { StyleSheet, View, Text } from "react-native";
import Colors from "@/constants/colors";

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

function MapLegend() {
  return (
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
  );
}

export default function RouteMap({ stops }: RouteMapProps) {
  const mapMarkers = stops.filter((s) => s.coords);
  if (mapMarkers.length < 2) return null;

  return (
    <View style={styles.webMapFallback}>
      <View style={styles.webMapIcon}>
        <Text style={styles.webMapEmoji}>
          {mapMarkers.length} locations on route
        </Text>
      </View>
      <Text style={styles.webMapNote}>Map available on mobile device</Text>
      <MapLegend />
    </View>
  );
}

const styles = StyleSheet.create({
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
  webMapFallback: {
    borderRadius: 16,
    backgroundColor: Colors.surface,
    padding: 20,
    alignItems: "center",
    gap: 8,
  },
  webMapIcon: {
    paddingVertical: 20,
  },
  webMapEmoji: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
  },
  webMapNote: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    marginBottom: 8,
  },
});
