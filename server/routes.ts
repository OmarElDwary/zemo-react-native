import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { phone, password } = req.body;
      if (!phone || !password) {
        return res.status(400).json({ error: "Phone and password are required" });
      }

      let user = await storage.getUserByPhone(phone);
      if (user) {
        if (user.password !== password) {
          return res.status(401).json({ error: "Invalid password" });
        }
      } else {
        user = await storage.createUser({
          username: phone,
          password,
          phone,
          firstName: null,
          lastName: null,
          age: null,
          gender: null,
          accountType: null,
          companyName: null,
        });
      }

      res.json({
        id: user.id,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        age: user.age,
        gender: user.gender,
        accountType: user.accountType,
        companyName: user.companyName,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Login failed" });
    }
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const { phone, password, firstName, lastName, age, gender, accountType, companyName } = req.body;
      if (!phone || !password) {
        return res.status(400).json({ error: "Phone and password are required" });
      }

      const normalizedPhone = phone.replace(/\D/g, "");

      const existing = await storage.getUserByPhone(normalizedPhone);
      if (existing) {
        return res.status(409).json({ error: "User with this phone already exists" });
      }

      const user = await storage.createUser({
        username: normalizedPhone,
        password,
        phone: normalizedPhone,
        firstName: firstName || null,
        lastName: lastName || null,
        age: age || null,
        gender: gender || null,
        accountType: accountType || null,
        companyName: companyName || null,
      });

      res.status(201).json({
        id: user.id,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        age: user.age,
        gender: user.gender,
        accountType: user.accountType,
        companyName: user.companyName,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Registration failed" });
    }
  });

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
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      let joinCode = "";
      let attempts = 0;
      const maxAttempts = 20;
      while (attempts < maxAttempts) {
        joinCode = "";
        for (let i = 0; i < 6; i++) joinCode += chars.charAt(Math.floor(Math.random() * chars.length));
        const existing = await storage.getTripByJoinCode(joinCode);
        if (!existing) break;
        attempts++;
        if (attempts >= maxAttempts) {
          return res.status(500).json({ error: "Could not generate a unique join code. Please try again." });
        }
      }
      const tripData = { ...req.body, joinCode };
      const trip = await storage.createTrip(tripData);
      res.status(201).json(trip);
    } catch (err: any) {
      res.status(400).json({ error: err.message || "Failed to create trip" });
    }
  });

  app.get("/api/trips/lookup", async (req, res) => {
    const code = req.query.code as string;
    if (!code || !code.trim()) {
      return res.status(400).json({ error: "Join code is required" });
    }

    const trip = await storage.getTripByJoinCode(code);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    if (trip.status !== "active") {
      return res.status(404).json({ error: "Trip is no longer active" });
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
    const joinRequest = await storage.getJoinRequest(req.params.id);
    if (!joinRequest) {
      return res.status(404).json({ error: "Join request not found" });
    }

    const trip = await storage.getTrip(joinRequest.tripId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const existingRequests = await storage.getJoinRequestsForTrip(trip.id);
    const acceptedCount = existingRequests.filter((r) => r.status === "accepted").length;
    const totalSeats = trip.vehicles.reduce((sum, v) => sum + v.seats, 0);

    if (acceptedCount >= totalSeats) {
      return res.status(409).json({ error: "Trip is full — no seats available" });
    }

    const updated = await storage.updateJoinRequestStatus(req.params.id, "accepted");
    res.json(updated);
  });

  app.post("/api/join-requests/:id/reject", async (req, res) => {
    const updated = await storage.updateJoinRequestStatus(req.params.id, "rejected");
    if (!updated) {
      return res.status(404).json({ error: "Join request not found" });
    }
    res.json(updated);
  });

  app.post("/api/trips/:id/kick-rider", async (req, res) => {
    const { joinRequestId } = req.body;
    if (!joinRequestId) {
      return res.status(400).json({ error: "joinRequestId is required" });
    }
    const updated = await storage.updateJoinRequestStatus(joinRequestId, "rejected");
    if (!updated) {
      return res.status(404).json({ error: "Join request not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/trips/:id/kick-driver", async (req, res) => {
    const { assignmentId } = req.body;
    if (!assignmentId) {
      return res.status(400).json({ error: "assignmentId is required" });
    }
    const trip = await storage.removeDriverAssignment(req.params.id, assignmentId);
    if (!trip) {
      return res.status(404).json({ error: "Trip or assignment not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/trips/:id/update-driver", async (req, res) => {
    const { assignmentId, driverFirstName, driverLastName, driverPhone, vehicleId, segmentFrom, segmentTo } = req.body;
    if (!assignmentId) {
      return res.status(400).json({ error: "assignmentId is required" });
    }
    const updates: any = {};
    if (driverFirstName !== undefined) updates.driverFirstName = driverFirstName;
    if (driverLastName !== undefined) updates.driverLastName = driverLastName;
    if (driverPhone !== undefined) updates.driverPhone = driverPhone;
    if (vehicleId !== undefined) updates.vehicleId = vehicleId;
    if (segmentFrom !== undefined) updates.segmentFrom = segmentFrom;
    if (segmentTo !== undefined) updates.segmentTo = segmentTo;
    const trip = await storage.updateDriverAssignment(req.params.id, assignmentId, updates);
    if (!trip) {
      return res.status(404).json({ error: "Trip or assignment not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/trips/:id/complete", async (req, res) => {
    const trip = await storage.getTrip(req.params.id);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    if (trip.status !== "active") {
      return res.status(400).json({ error: "Only active trips can be completed" });
    }
    const updated = await storage.updateTrip(req.params.id, { status: "completed" });
    res.json(updated);
  });

  app.post("/api/trips/:id/cancel", async (req, res) => {
    const trip = await storage.getTrip(req.params.id);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    if (trip.status !== "active") {
      return res.status(400).json({ error: "Only active trips can be cancelled" });
    }
    const updated = await storage.updateTrip(req.params.id, { status: "cancelled" });
    res.json(updated);
  });

  app.patch("/api/trips/:id", async (req, res) => {
    try {
      const { name } = req.body;
      if (!name || !name.trim()) {
        return res.status(400).json({ error: "Trip name is required" });
      }
      const updated = await storage.updateTrip(req.params.id, { name: name.trim() });
      if (!updated) {
        return res.status(404).json({ error: "Trip not found" });
      }
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to update trip" });
    }
  });

  app.delete("/api/trips/:id", async (req, res) => {
    const phone = req.query.phone as string;
    const trip = await storage.getTrip(req.params.id);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    if (phone) {
      const normalizedRequester = phone.replace(/\D/g, "");
      const normalizedOrganizer = trip.organizerPhone.replace(/\D/g, "");
      if (normalizedRequester !== normalizedOrganizer) {
        return res.status(403).json({ error: "Only the trip organizer can delete this trip" });
      }
    }
    const deleted = await storage.deleteTrip(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Trip not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/trips/:id/remove-vehicle", async (req, res) => {
    const { vehicleId } = req.body;
    if (!vehicleId) {
      return res.status(400).json({ error: "vehicleId is required" });
    }
    const trip = await storage.removeVehicle(req.params.id, vehicleId);
    if (!trip) {
      return res.status(404).json({ error: "Trip or vehicle not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/trips/:id/add-driver", async (req, res) => {
    const { driverPhone, driverFirstName, driverLastName, vehicleId, segmentFrom, segmentTo } = req.body;
    const trip = await storage.addDriverAssignment(req.params.id, {
      driverPhone: driverPhone || "",
      driverFirstName: driverFirstName || "",
      driverLastName: driverLastName || "",
      vehicleId: vehicleId || "",
      segmentFrom: segmentFrom || "",
      segmentTo: segmentTo || "",
    });
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/trips/:id/add-vehicle", async (req, res) => {
    const { name, seats } = req.body;
    const trip = await storage.addVehicle(req.params.id, {
      name: name || "New Vehicle",
      seats: seats || 0,
    });
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/trips/:id/deactivate-join-code", async (req, res) => {
    const trip = await storage.updateTrip(req.params.id, { joinCode: "" });
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/trips/:id/reactivate-join-code", async (req, res) => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 6; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    const trip = await storage.updateTrip(req.params.id, { joinCode: code });
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    res.json({ success: true, joinCode: code });
  });

  app.post("/api/trips/:id/skip-tomorrow", async (req, res) => {
    const trip = await storage.skipTripTomorrow(req.params.id);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/trips/:id/skip-me-tomorrow", async (req, res) => {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ error: "Phone is required" });
    }
    const trip = await storage.skipMeTomorrow(req.params.id, phone);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/trips/:id/leave", async (req, res) => {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ error: "Phone is required" });
    }
    const removed = await storage.leaveTrip(req.params.id, phone);
    if (!removed) {
      return res.status(404).json({ error: "No accepted join request found for this trip" });
    }
    res.json({ success: true });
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

  app.patch("/api/trips/:id/vehicles/:vehicleId", async (req, res) => {
    const { id, vehicleId } = req.params;
    const { name, seats } = req.body;
    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (seats !== undefined) updates.seats = seats;
    const trip = await storage.updateVehicle(id, vehicleId, updates);
    if (!trip) {
      return res.status(404).json({ error: "Trip or vehicle not found" });
    }
    res.json({ success: true });
  });

  app.get("/api/vehicles", async (req, res) => {
    const phone = req.query.phone as string;
    if (!phone) {
      return res.status(400).json({ error: "Phone is required" });
    }
    const vehicles = await storage.getVehiclesByPhone(phone);
    res.json(vehicles);
  });

  app.post("/api/vehicles", async (req, res) => {
    try {
      const { ownerPhone, name, plateLetters, plateNumbers, seats, type, isDefault } = req.body;
      if (!ownerPhone || !name) {
        return res.status(400).json({ error: "ownerPhone and name are required" });
      }
      const vehicle = await storage.createVehicle({
        ownerPhone,
        name,
        plateLetters: plateLetters || "",
        plateNumbers: plateNumbers || "",
        seats: seats || "4",
        type: type || "Car",
        isDefault: isDefault ?? false,
      });
      res.status(201).json(vehicle);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to create vehicle" });
    }
  });

  app.patch("/api/vehicles/:id", async (req, res) => {
    const { name, plateLetters, plateNumbers, seats, type, isDefault } = req.body;
    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (plateLetters !== undefined) updates.plateLetters = plateLetters;
    if (plateNumbers !== undefined) updates.plateNumbers = plateNumbers;
    if (seats !== undefined) updates.seats = seats;
    if (type !== undefined) updates.type = type;
    if (isDefault !== undefined) updates.isDefault = isDefault;
    const vehicle = await storage.updateVehicleById(req.params.id, updates);
    if (!vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }
    res.json(vehicle);
  });

  app.delete("/api/vehicles/:id", async (req, res) => {
    const deleted = await storage.deleteVehicleById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Vehicle not found" });
    }
    res.json({ success: true });
  });

  app.get("/api/user-stats", async (req, res) => {
    const phone = req.query.phone as string;
    if (!phone) {
      return res.status(400).json({ error: "Phone is required" });
    }
    const normalizedPhone = phone.replace(/\D/g, "");

    const organized = await storage.getTripsByOrganizer(phone);
    const tripCount = organized.length;

    const allTrips = await storage.getAllTrips();
    let driverCount = 0;
    for (const trip of allTrips) {
      const isDriver = trip.driverAssignments.some(
        (da) => da.driverPhone.replace(/\D/g, "") === normalizedPhone
      );
      if (isDriver) driverCount++;
    }

    const joinRequests = await storage.getJoinRequestsByPhone(phone);
    const riderCount = joinRequests.filter((r) => r.status === "accepted").length;

    res.json({ tripCount, driverCount, riderCount });
  });

  app.get("/api/notifications", async (req, res) => {
    const phone = req.query.phone as string;
    if (!phone) {
      return res.status(400).json({ error: "Phone is required" });
    }
    const normalizedPhone = phone.replace(/\D/g, "");

    const organizedTrips = await storage.getTripsByOrganizer(phone);

    const notifications: Array<{
      id: string;
      type: string;
      title: string;
      body: string;
      time: string;
      read: boolean;
      tripId: string;
    }> = [];

    for (const trip of organizedTrips) {
      const joinRequests = await storage.getJoinRequestsForTrip(trip.id);
      for (const jr of joinRequests) {
        const type =
          jr.status === "pending"
            ? "invite"
            : jr.status === "accepted"
            ? "complete"
            : "update";
        const title =
          jr.status === "pending"
            ? "New join request"
            : jr.status === "accepted"
            ? "Request accepted"
            : "Request rejected";
        const body =
          jr.status === "pending"
            ? `${jr.requesterName || "Someone"} wants to join "${trip.name}"`
            : jr.status === "accepted"
            ? `${jr.requesterName || "Someone"} was accepted into "${trip.name}"`
            : `${jr.requesterName || "Someone"} was rejected from "${trip.name}"`;

        notifications.push({
          id: jr.id,
          type,
          title,
          body,
          time: jr.createdAt,
          read: jr.status !== "pending",
          tripId: trip.id,
        });
      }
    }

    const myJoinRequests = await storage.getJoinRequestsByPhone(phone);
    for (const jr of myJoinRequests) {
      const trip = await storage.getTrip(jr.tripId);
      const tripName = trip?.name || "Unknown Trip";

      if (jr.status === "accepted") {
        notifications.push({
          id: `accepted-${jr.id}`,
          type: "complete",
          title: "Request accepted",
          body: `You were accepted into "${tripName}"`,
          time: jr.createdAt,
          read: true,
          tripId: jr.tripId,
        });
      } else if (jr.status === "rejected") {
        notifications.push({
          id: `rejected-${jr.id}`,
          type: "update",
          title: "Request rejected",
          body: `Your request to join "${tripName}" was rejected`,
          time: jr.createdAt,
          read: true,
          tripId: jr.tripId,
        });
      } else if (jr.status === "pending") {
        notifications.push({
          id: `pending-${jr.id}`,
          type: "trip",
          title: "Request pending",
          body: `Your request to join "${tripName}" is pending`,
          time: jr.createdAt,
          read: false,
          tripId: jr.tripId,
        });
      }
    }

    notifications.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

    res.json(notifications);
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { phone, password } = req.body;
      if (!phone || !password) {
        return res.status(400).json({ error: "Phone and password are required" });
      }

      const updated = await storage.updateUserPassword(phone, password);
      if (!updated) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Password reset failed" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
