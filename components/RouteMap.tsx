import { StyleSheet, View, Text, Platform } from "react-native";
import Colors from "@/constants/colors";
import { useEffect, useRef } from "react";

let MapView: any = null;
let Marker: any = null;
let Polyline: any = null;

if (Platform.OS !== "web") {
  const Maps = require("react-native-maps");
  MapView = Maps.default;
  Marker = Maps.Marker;
  Polyline = Maps.Polyline;
}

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

function WebMapFallback({ stops, driverLocation }: { stops: RouteStop[]; driverLocation?: DriverLocation }) {
  const mapMarkers = stops.filter((s) => s.coords);

  return (
    <View style={styles.webMap}>
      <View style={styles.webMapRoute}>
        {stops.map((stop, i) => (
          <View key={i} style={styles.webMapStop}>
            {i > 0 && <View style={styles.webMapLine} />}
            <View style={styles.webMapStopRow}>
              <View style={[styles.webMapDot, { backgroundColor: getMarkerColor(stop.type) }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.webMapStopName} numberOfLines={1}>{stop.name}</Text>
                <Text style={styles.webMapStopType}>{getStopLabel(stop.type)}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
      {driverLocation && (
        <View style={styles.driverIndicator}>
          <View style={styles.driverPulse} />
          <Text style={styles.driverIndicatorText}>{driverLocation.driverName} is on the road</Text>
        </View>
      )}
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
    </View>
  );
}

export default function RouteMap({ stops, driverLocation, compact = false, interactive = false }: RouteMapProps) {
  const mapRef = useRef<any>(null);
  const mapMarkers = stops.filter((s) => s.coords);

  if (Platform.OS === "web" || !MapView) {
    return <WebMapFallback stops={stops} driverLocation={driverLocation} />;
  }

  if (mapMarkers.length < 2) {
    return <WebMapFallback stops={stops} driverLocation={driverLocation} />;
  }

  const allCoords = [
    ...mapMarkers.map((s) => ({ latitude: s.coords!.lat, longitude: s.coords!.lng })),
    ...(driverLocation ? [{ latitude: driverLocation.lat, longitude: driverLocation.lng }] : []),
  ];

  const polylineCoords = mapMarkers.map((s) => ({
    latitude: s.coords!.lat,
    longitude: s.coords!.lng,
  }));

  const fitMap = () => {
    if (mapRef.current && allCoords.length >= 2) {
      mapRef.current.fitToCoordinates(allCoords, {
        edgePadding: { top: 60, right: 40, bottom: 60, left: 40 },
        animated: true,
      });
    }
  };

  const initialRegion = {
    latitude: allCoords.reduce((sum, c) => sum + c.latitude, 0) / allCoords.length,
    longitude: allCoords.reduce((sum, c) => sum + c.longitude, 0) / allCoords.length,
    latitudeDelta: 0.5,
    longitudeDelta: 0.5,
  };

  return (
    <View style={[styles.mapContainer, compact && styles.mapCompact, interactive && styles.mapInteractive]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        initialRegion={initialRegion}
        onLayout={fitMap}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        pitchEnabled={false}
        rotateEnabled={false}
        customMapStyle={darkMapStyle}
      >
        {mapMarkers.map((stop, i) => (
          <Marker
            key={`stop-${i}`}
            coordinate={{ latitude: stop.coords!.lat, longitude: stop.coords!.lng }}
            title={stop.name}
            description={getStopLabel(stop.type)}
            pinColor={getMarkerColor(stop.type)}
          />
        ))}

        {driverLocation && (
          <Marker
            coordinate={{ latitude: driverLocation.lat, longitude: driverLocation.lng }}
            title={driverLocation.driverName}
            description="Driver"
            pinColor="#22D3EE"
          />
        )}

        <Polyline
          coordinates={polylineCoords}
          strokeColor={Colors.primary}
          strokeWidth={3}
          lineDashPattern={[8, 4]}
        />
      </MapView>

      {!interactive && (
        <View style={styles.mapOverlayLabel}>
          <Text style={styles.mapOverlayText}>Tap to expand</Text>
        </View>
      )}
    </View>
  );
}

const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#1d1d1d" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8a8a8a" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1d1d1d" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#2c2c2c" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#7a7a7a" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0e0e0e" }] },
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "transit", elementType: "labels", stylers: [{ visibility: "off" }] },
];

const styles = StyleSheet.create({
  mapContainer: {
    height: 200,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: Colors.surface,
  },
  mapCompact: {
    height: 160,
  },
  mapInteractive: {
    height: "100%" as any,
    borderRadius: 0,
  },
  mapOverlayLabel: {
    position: "absolute",
    bottom: 12,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.7)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  mapOverlayText: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    color: Colors.text,
  },
  webMap: {
    borderRadius: 16,
    backgroundColor: Colors.surface,
    padding: 16,
    gap: 12,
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
    paddingVertical: 6,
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
  driverIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(34, 211, 238, 0.1)",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.2)",
  },
  driverPulse: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#22D3EE",
  },
  driverIndicatorText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: "#22D3EE",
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
});
