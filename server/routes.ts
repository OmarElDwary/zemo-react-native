import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/users/lookup-phone", async (req, res) => {
    const phone = req.query.phone as string;
    if (!phone) {
      return res.status(400).json({ error: "Phone number is required" });
    }

    const user = await storage.getUserByPhone(phone);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      phone: user.phone || "",
    });
  });

  app.post("/api/trips", async (req, res) => {
    try {
      const trip = await storage.createTrip(req.body);
      res.status(201).json(trip);
    } catch (err: any) {
      res.status(400).json({ error: err.message || "Failed to create trip" });
    }
  });

  app.get("/api/trips/lookup", async (req, res) => {
    const code = req.query.code as string;
    if (!code) {
      return res.status(400).json({ error: "Join code is required" });
    }

    const trip = await storage.getTripByJoinCode(code);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const joinRequests = await storage.getJoinRequestsForTrip(trip.id);
    const acceptedCount = joinRequests.filter((r) => r.status === "accepted").length;
    const totalSeats = trip.vehicles.reduce((sum, v) => sum + v.seats, 0);

    res.json({
      id: trip.id,
      name: trip.name || "Unnamed Trip",
      type: trip.type,
      pickupHub: trip.pickupHub,
      dropoffHub: trip.dropoffHub,
      scheduleType: trip.scheduleType,
      scheduleDate: trip.scheduleDate,
      scheduleTime: trip.scheduleTime,
      organizerName: trip.organizerName,
      riders: acceptedCount,
      seats: totalSeats,
      stopPoints: trip.stopPoints,
    });
  });

  app.post("/api/trips/:id/join-request", async (req, res) => {
    const tripId = req.params.id;
    const trip = await storage.getTrip(tripId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const { requesterPhone, requesterName, pickup, dropoff } = req.body;
    if (!pickup || !dropoff) {
      return res.status(400).json({ error: "Pickup and dropoff are required" });
    }

    const existing = await storage.getJoinRequestsForTrip(tripId);
    const alreadyRequested = existing.find(
      (r) => r.requesterPhone.replace(/\D/g, "") === (requesterPhone || "").replace(/\D/g, "") && r.status !== "rejected"
    );
    if (alreadyRequested) {
      return res.status(409).json({ error: "You already have a pending or accepted request for this trip" });
    }

    const joinRequest = await storage.createJoinRequest({
      tripId,
      requesterPhone: requesterPhone || "",
      requesterName: requesterName || "",
      pickup,
      dropoff,
    });

    res.status(201).json(joinRequest);
  });

  app.get("/api/trips/:id/join-requests", async (req, res) => {
    const tripId = req.params.id;
    const requests = await storage.getJoinRequestsForTrip(tripId);
    res.json(requests);
  });

  app.post("/api/join-requests/:id/accept", async (req, res) => {
    const updated = await storage.updateJoinRequestStatus(req.params.id, "accepted");
    if (!updated) {
      return res.status(404).json({ error: "Join request not found" });
    }
    res.json(updated);
  });

  app.post("/api/join-requests/:id/reject", async (req, res) => {
    const updated = await storage.updateJoinRequestStatus(req.params.id, "rejected");
    if (!updated) {
      return res.status(404).json({ error: "Join request not found" });
    }
    res.json(updated);
  });

  app.get("/api/trips/:id", async (req, res) => {
    const trip = await storage.getTrip(req.params.id);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const joinRequests = await storage.getJoinRequestsForTrip(trip.id);
    res.json({ ...trip, joinRequests });
  });

  app.get("/api/my-trips", async (req, res) => {
    const phone = req.query.phone as string;
    if (!phone) {
      return res.status(400).json({ error: "Phone is required" });
    }
    const normalizedPhone = phone.replace(/\D/g, "");

    const organized = await storage.getTripsByOrganizer(phone);

    const joinRequests = await storage.getJoinRequestsByPhone(phone);
    const acceptedRequests = joinRequests.filter((r) => r.status === "accepted");

    const joinedTripIds = acceptedRequests.map((r) => r.tripId);
    const joinedTrips: any[] = [];
    for (const tripId of joinedTripIds) {
      const trip = await storage.getTrip(tripId);
      if (trip && !organized.find((o) => o.id === tripId)) {
        joinedTrips.push({ ...trip, role: "passenger" });
      }
    }

    const allTrips = await storage.getAllTrips();
    const driverTrips: any[] = [];
    for (const trip of allTrips) {
      const isDriver = trip.driverAssignments.some(
        (da) => da.driverPhone.replace(/\D/g, "") === normalizedPhone
      );
      if (isDriver && !organized.find((o) => o.id === trip.id) && !joinedTrips.find((j) => j.id === trip.id)) {
        driverTrips.push({ ...trip, role: "driver" });
      }
    }

    const result = [
      ...organized.map((t) => ({ ...t, role: "organizer" })),
      ...joinedTrips,
      ...driverTrips,
    ];

    res.json(result);
  });

  app.get("/api/my-join-requests", async (req, res) => {
    const phone = req.query.phone as string;
    if (!phone) {
      return res.status(400).json({ error: "Phone is required" });
    }

    const requests = await storage.getJoinRequestsByPhone(phone);
    const result = [];
    for (const r of requests) {
      const trip = await storage.getTrip(r.tripId);
      result.push({
        ...r,
        tripName: trip?.name || "Unknown Trip",
        tripPickupHub: trip?.pickupHub || "",
        tripDropoffHub: trip?.dropoffHub || "",
      });
    }
    res.json(result);
  });

  const httpServer = createServer(app);

  return httpServer;
}
