import { StyleSheet, View, Text, Platform } from "react-native";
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

interface DriverLocation {
  lat: number;
  lng: number;
  driverName: string;
}

interface RouteMapProps {
  stops: RouteStop[];
  driverLocation?: DriverLocation;
  compact?: boolean;
  interactive?: boolean;
}

function getMarkerColor(type: string): string {
  switch (type) {
    case "start":
      return Colors.success;
    case "end":
      return Colors.primary;
    case "pickup":
      return "#3B82F6";
    case "dropoff":
      return "#A855F7";
    case "rest":
      return Colors.warning;
    default:
      return Colors.textMuted;
  }
}

function getStopLabel(type: string): string {
  switch (type) {
    case "start":
      return "Pickup Hub";
    case "end":
      return "Drop-off Hub";
    case "pickup":
      return "Pickup Stop";
    case "dropoff":
      return "Drop-off Stop";
    case "rest":
      return "Rest Stop";
    default:
      return "Stop";
  }
}

export default function RouteMap({ stops, driverLocation, compact = false, interactive = false }: RouteMapProps) {
  return (
    <View style={[styles.webMap, interactive && styles.webMapInteractive, compact && styles.webMapCompact]}>
      <View style={styles.webMapRoute}>
        {stops.map((stop, i) => (
          <View key={i} style={styles.webMapStop}>
            {i > 0 && <View style={[styles.webMapLine, compact && styles.webMapLineCompact]} />}
            <View style={[styles.webMapStopRow, compact && styles.webMapStopRowCompact]}>
              <View style={[styles.webMapDot, { backgroundColor: getMarkerColor(stop.type) }, compact && styles.webMapDotCompact]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.webMapStopName, compact && styles.webMapStopNameCompact]} numberOfLines={1}>{stop.name}</Text>
                {!compact && <Text style={styles.webMapStopType}>{getStopLabel(stop.type)}</Text>}
              </View>
              {!compact && stop.coords && (
                <Text style={styles.coordsText}>
                  {stop.coords.lat.toFixed(2)}, {stop.coords.lng.toFixed(2)}
                </Text>
              )}
            </View>
          </View>
        ))}
      </View>
      {driverLocation && (
        <View style={[styles.driverIndicator, compact && styles.driverIndicatorCompact]}>
          <View style={styles.driverPulse} />
          <View style={{ flex: 1 }}>
            <Text style={styles.driverIndicatorName}>{driverLocation.driverName}</Text>
            {!compact && <Text style={styles.driverIndicatorStatus}>Currently on route</Text>}
          </View>
        </View>
      )}
      {!compact && (
        <View style={styles.webMapLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.success }]} />
            <Text style={styles.legendText}>Pickup</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: "#3B82F6" }]} />
            <Text style={styles.legendText}>Stops</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
            <Text style={styles.legendText}>Drop-off</Text>
          </View>
          {driverLocation && (
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: "#22D3EE" }]} />
              <Text style={styles.legendText}>Driver</Text>
            </View>
          )}
        </View>
      )}
      {!interactive && !compact && (
        <View style={styles.tapHint}>
          <Text style={styles.tapHintText}>Tap to expand map</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  webMap: {
    borderRadius: 16,
    backgroundColor: Colors.surface,
    padding: 16,
    gap: 12,
  },
  webMapInteractive: {
    flex: 1,
    borderRadius: 0,
    padding: 20,
  },
  webMapRoute: {
    gap: 0,
  },
  webMapStop: {
    position: "relative",
  },
  webMapLine: {
    position: "absolute",
    left: 7,
    top: 0,
    width: 2,
    height: 8,
    backgroundColor: Colors.border,
  },
  webMapStopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  webMapDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.background,
  },
  webMapStopName: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  webMapStopType: {
    fontSize: 11,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  coordsText: {
    fontSize: 10,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  driverIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(34, 211, 238, 0.08)",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.2)",
  },
  driverPulse: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#22D3EE",
  },
  driverIndicatorName: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
    color: "#22D3EE",
  },
  driverIndicatorStatus: {
    fontSize: 11,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  webMapLegend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  tapHint: {
    alignItems: "center",
    paddingTop: 4,
  },
  tapHintText: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    color: Colors.primary,
  },
  webMapCompact: {
    padding: 10,
    gap: 6,
    borderRadius: 12,
  },
  webMapLineCompact: {
    height: 4,
    left: 5,
  },
  webMapStopRowCompact: {
    gap: 8,
    paddingVertical: 4,
  },
  webMapDotCompact: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  webMapStopNameCompact: {
    fontSize: 12,
  },
  driverIndicatorCompact: {
    padding: 8,
    gap: 8,
    borderRadius: 8,
  },
});
