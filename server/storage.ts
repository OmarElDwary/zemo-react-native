import { type User, type InsertUser } from "@shared/schema";
import { randomUUID } from "crypto";

export interface Coords {
  lat: number;
  lng: number;
}

export interface DriverLocation {
  lat: number;
  lng: number;
  driverName: string;
  updatedAt: string;
}

export interface Trip {
  id: string;
  name: string;
  type: "one-way" | "round-trip";
  pickupHub: string;
  pickupHubCoords?: Coords;
  dropoffHub: string;
  dropoffHubCoords?: Coords;
  driverLocation?: DriverLocation;
  stopPoints: Array<{
    id: string;
    name: string;
    type: "pickup" | "dropoff" | "rest";
    riderFirstName: string;
    riderLastName: string;
    riderPhone: string;
    order: number;
    coords?: Coords;
  }>;
  vehicles: Array<{
    id: string;
    name: string;
    seats: number;
  }>;
  driverAssignments: Array<{
    id: string;
    driverPhone: string;
    driverFirstName: string;
    driverLastName: string;
    vehicleId: string;
    segmentFrom: string;
    segmentTo: string;
  }>;
  scheduleType: "now" | "scheduled" | "draft" | "recurring";
  recurringDays?: string[];
  scheduleDate: string;
  scheduleTime: string;
  endTime: string;
  returnTime: string;
  returnEndTime: string;
  joinCode: string;
  organizerPhone: string;
  organizerName: string;
  skippedDates?: string[];
  skippedUsers?: Array<{ phone: string; date: string }>;
  status: "active" | "completed" | "cancelled";
  createdAt: string;
}

export interface JoinRequest {
  id: string;
  tripId: string;
  requesterPhone: string;
  requesterName: string;
  pickup: string;
  dropoff: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
}

export interface UserVehicle {
  id: string;
  ownerPhone: string;
  name: string;
  plateLetters: string;
  plateNumbers: string;
  seats: string;
  type: "Car" | "Micro" | "Mini" | "Bus";
  isDefault: boolean;
  createdAt: string;
}

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  getVehiclesByPhone(phone: string): Promise<UserVehicle[]>;
  createVehicle(vehicle: Omit<UserVehicle, "id" | "createdAt">): Promise<UserVehicle>;
  updateVehicleById(id: string, updates: Partial<Omit<UserVehicle, "id" | "createdAt" | "ownerPhone">>): Promise<UserVehicle | undefined>;
  deleteVehicleById(id: string): Promise<boolean>;

  createTrip(trip: Omit<Trip, "id" | "createdAt">): Promise<Trip>;
  getTripByJoinCode(code: string): Promise<Trip | undefined>;
  getTrip(id: string): Promise<Trip | undefined>;
  getTripsByOrganizer(phone: string): Promise<Trip[]>;

  getAllTrips(): Promise<Trip[]>;
  updateTrip(id: string, updates: Partial<Trip>): Promise<Trip | undefined>;
  removeDriverAssignment(tripId: string, assignmentId: string): Promise<Trip | undefined>;
  updateDriverAssignment(tripId: string, assignmentId: string, updates: Partial<Trip["driverAssignments"][0]>): Promise<Trip | undefined>;
  deleteTrip(id: string): Promise<boolean>;
  removeVehicle(tripId: string, vehicleId: string): Promise<Trip | undefined>;
  addDriverAssignment(tripId: string, assignment: Omit<Trip["driverAssignments"][0], "id">): Promise<Trip | undefined>;
  addVehicle(tripId: string, vehicle: Omit<Trip["vehicles"][0], "id">): Promise<Trip | undefined>;
  updateVehicle(tripId: string, vehicleId: string, updates: Partial<Omit<Trip["vehicles"][0], "id">>): Promise<Trip | undefined>;
  createJoinRequest(req: Omit<JoinRequest, "id" | "createdAt" | "status">): Promise<JoinRequest>;
  getJoinRequestsForTrip(tripId: string): Promise<JoinRequest[]>;
  getJoinRequestsByPhone(phone: string): Promise<JoinRequest[]>;
  updateJoinRequestStatus(id: string, status: "accepted" | "rejected"): Promise<JoinRequest | undefined>;
  getJoinRequest(id: string): Promise<JoinRequest | undefined>;
  skipTripTomorrow(tripId: string): Promise<Trip | undefined>;
  skipMeTomorrow(tripId: string, phone: string): Promise<Trip | undefined>;
  leaveTrip(tripId: string, phone: string): Promise<boolean>;
  updateUserPassword(phone: string, newPassword: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private trips: Map<string, Trip>;
  private joinRequests: Map<string, JoinRequest>;
  private vehicles: Map<string, UserVehicle>;

  constructor() {
    this.users = new Map();
    this.trips = new Map();
    this.joinRequests = new Map();
    this.vehicles = new Map();
    this.seedExampleTrips();
  }

  private seedExampleTrips() {
    const userPhone = "01012345678";

    this.users.set("seed-user-1", {
      id: "seed-user-1",
      username: userPhone,
      password: "test1234",
      phone: userPhone,
      firstName: "Alex",
      lastName: "Morgan",
      age: null,
      gender: null,
      accountType: "personal",
      companyName: null,
    });
    this.userIdCounter = 2;

    const trip1: Trip = {
      id: "seed-organizer-1",
      name: "Weekend Beach Trip",
      type: "round-trip",
      pickupHub: "Downtown Station",
      pickupHubCoords: { lat: 30.0444, lng: 31.2357 },
      dropoffHub: "Sunset Beach Resort",
      dropoffHubCoords: { lat: 31.2001, lng: 29.9187 },
      stopPoints: [
        { id: "sp1", name: "Mall Entrance", type: "pickup", riderFirstName: "Sara", riderLastName: "Ali", riderPhone: "01198765432", order: 1, coords: { lat: 30.1005, lng: 31.3290 } },
      ],
      vehicles: [{ id: "v1", name: "Toyota HiAce", seats: 12 }],
      driverAssignments: [{ id: "da1", driverPhone: "01155556666", driverFirstName: "Ahmed", driverLastName: "Hassan", vehicleId: "v1", segmentFrom: "Downtown Station", segmentTo: "Sunset Beach Resort" }],
      driverLocation: { lat: 30.0720, lng: 31.2800, driverName: "Ahmed Hassan", updatedAt: new Date().toISOString() },
      scheduleType: "recurring",
      recurringDays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      scheduleDate: "",
      scheduleTime: "08:00 AM",
      endTime: "",
      returnTime: "06:00 PM",
      returnEndTime: "",
      joinCode: "BEACH1",
      organizerPhone: userPhone,
      organizerName: "John Doe",
      status: "active",
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const trip2: Trip = {
      id: "seed-rider-1",
      name: "Office Commute",
      type: "one-way",
      pickupHub: "City Center Mall",
      pickupHubCoords: { lat: 30.0626, lng: 31.2497 },
      dropoffHub: "Tech Park Campus",
      dropoffHubCoords: { lat: 30.0131, lng: 31.2089 },
      stopPoints: [],
      vehicles: [{ id: "v2", name: "Mercedes Sprinter", seats: 15 }],
      driverAssignments: [{ id: "da2", driverPhone: "01177778888", driverFirstName: "Omar", driverLastName: "Khalil", vehicleId: "v2", segmentFrom: "City Center Mall", segmentTo: "Tech Park Campus" }],
      driverLocation: { lat: 30.0400, lng: 31.2300, driverName: "Omar Khalil", updatedAt: new Date().toISOString() },
      scheduleType: "recurring",
      recurringDays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      scheduleDate: "",
      scheduleTime: "07:30 AM",
      endTime: "",
      returnTime: "",
      returnEndTime: "",
      joinCode: "OFFICE1",
      organizerPhone: "01199998888",
      organizerName: "Mike Smith",
      status: "active",
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const trip3: Trip = {
      id: "seed-driver-1",
      name: "Airport Shuttle",
      type: "one-way",
      pickupHub: "Hotel Grand Plaza",
      pickupHubCoords: { lat: 30.0480, lng: 31.2337 },
      dropoffHub: "International Airport",
      dropoffHubCoords: { lat: 30.1219, lng: 31.4056 },
      stopPoints: [
        { id: "sp2", name: "Convention Center", type: "pickup", riderFirstName: "Layla", riderLastName: "Nour", riderPhone: "01133334444", order: 1, coords: { lat: 30.0735, lng: 31.3075 } },
      ],
      vehicles: [{ id: "v3", name: "Ford Transit", seats: 8 }],
      driverAssignments: [{ id: "da3", driverPhone: userPhone, driverFirstName: "John", driverLastName: "Doe", vehicleId: "v3", segmentFrom: "Hotel Grand Plaza", segmentTo: "International Airport" }],
      driverLocation: { lat: 30.0600, lng: 31.2700, driverName: "John Doe", updatedAt: new Date().toISOString() },
      scheduleType: "recurring",
      recurringDays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      scheduleDate: "",
      scheduleTime: "05:00 AM",
      endTime: "",
      returnTime: "",
      returnEndTime: "",
      joinCode: "FLY001",
      organizerPhone: "01122223333",
      organizerName: "Nadia Mostafa",
      status: "active",
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const trip4: Trip = {
      id: "seed-history-organizer",
      name: "Company Retreat",
      type: "round-trip",
      pickupHub: "Main Office",
      pickupHubCoords: { lat: 30.0500, lng: 31.2400 },
      dropoffHub: "Mountain Lodge",
      dropoffHubCoords: { lat: 30.3800, lng: 30.9300 },
      stopPoints: [],
      vehicles: [{ id: "v4", name: "Bus A", seats: 30 }],
      driverAssignments: [{ id: "da4", driverPhone: "01144445555", driverFirstName: "Tarek", driverLastName: "Saeed", vehicleId: "v4", segmentFrom: "Main Office", segmentTo: "Mountain Lodge" }],
      scheduleType: "scheduled",
      scheduleDate: "2026-01-20",
      scheduleTime: "09:00 AM",
      endTime: "",
      returnTime: "04:00 PM",
      returnEndTime: "",
      joinCode: "RETRT1",
      organizerPhone: userPhone,
      organizerName: "John Doe",
      status: "completed",
      createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const trip5: Trip = {
      id: "seed-history-rider",
      name: "Stadium Game Day",
      type: "one-way",
      pickupHub: "University Gate",
      pickupHubCoords: { lat: 30.0274, lng: 31.2087 },
      dropoffHub: "National Stadium",
      dropoffHubCoords: { lat: 30.0690, lng: 31.3130 },
      stopPoints: [],
      vehicles: [{ id: "v5", name: "Minibus", seats: 20 }],
      driverAssignments: [{ id: "da5", driverPhone: "01166667777", driverFirstName: "Youssef", driverLastName: "Fawzy", vehicleId: "v5", segmentFrom: "University Gate", segmentTo: "National Stadium" }],
      scheduleType: "scheduled",
      scheduleDate: "2026-01-15",
      scheduleTime: "03:00 PM",
      endTime: "",
      returnTime: "",
      returnEndTime: "",
      joinCode: "GAME01",
      organizerPhone: "01188889999",
      organizerName: "Ali Farid",
      status: "completed",
      createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const trip6: Trip = {
      id: "seed-history-driver",
      name: "Wedding Transport",
      type: "one-way",
      pickupHub: "Bride's House",
      pickupHubCoords: { lat: 30.0561, lng: 31.2394 },
      dropoffHub: "Grand Ballroom",
      dropoffHubCoords: { lat: 30.0710, lng: 31.3466 },
      stopPoints: [
        { id: "sp3", name: "Groom's House", type: "pickup", riderFirstName: "Karim", riderLastName: "Nabil", riderPhone: "01155553333", order: 1, coords: { lat: 30.0640, lng: 31.2800 } },
      ],
      vehicles: [{ id: "v6", name: "Luxury Van", seats: 7 }],
      driverAssignments: [{ id: "da6", driverPhone: userPhone, driverFirstName: "John", driverLastName: "Doe", vehicleId: "v6", segmentFrom: "Bride's House", segmentTo: "Grand Ballroom" }],
      scheduleType: "scheduled",
      scheduleDate: "2026-01-10",
      scheduleTime: "06:00 PM",
      endTime: "",
      returnTime: "",
      returnEndTime: "",
      joinCode: "WED001",
      organizerPhone: "01111112222",
      organizerName: "Hana Samir",
      status: "completed",
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    };

    [trip1, trip2, trip3, trip4, trip5, trip6].forEach((t) => this.trips.set(t.id, t));

    const jr1: JoinRequest = {
      id: "seed-jr-1",
      tripId: "seed-rider-1",
      requesterPhone: userPhone,
      requesterName: "John Doe",
      pickup: "City Center Mall",
      dropoff: "Tech Park Campus",
      status: "accepted",
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const jr2: JoinRequest = {
      id: "seed-jr-2",
      tripId: "seed-history-rider",
      requesterPhone: userPhone,
      requesterName: "John Doe",
      pickup: "University Gate",
      dropoff: "National Stadium",
      status: "accepted",
      createdAt: new Date(Date.now() - 24 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const jr3: JoinRequest = {
      id: "seed-jr-3",
      tripId: "seed-organizer-1",
      requesterPhone: "01198765432",
      requesterName: "Sara Ali",
      pickup: "Mall Entrance",
      dropoff: "Sunset Beach Resort",
      status: "accepted",
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const jr4: JoinRequest = {
      id: "seed-jr-4",
      tripId: "seed-organizer-1",
      requesterPhone: "01177771111",
      requesterName: "Mona Gamal",
      pickup: "Downtown Station",
      dropoff: "Sunset Beach Resort",
      status: "accepted",
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const jr5: JoinRequest = {
      id: "seed-jr-5",
      tripId: "seed-organizer-1",
      requesterPhone: "01144449999",
      requesterName: "Khaled Youssef",
      pickup: "Downtown Station",
      dropoff: "Mall Entrance",
      status: "pending",
      createdAt: new Date(Date.now() - 0.5 * 24 * 60 * 60 * 1000).toISOString(),
    };

    [jr1, jr2, jr3, jr4, jr5].forEach((r) => this.joinRequests.set(r.id, r));
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const normalized = phone.replace(/\D/g, "");
    return Array.from(this.users.values()).find((user) => {
      if (!user.phone) return false;
      return user.phone.replace(/\D/g, "") === normalized;
    });
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      phone: insertUser.phone ?? null,
      firstName: insertUser.firstName ?? null,
      lastName: insertUser.lastName ?? null,
      age: insertUser.age ?? null,
      gender: insertUser.gender ?? null,
      accountType: insertUser.accountType ?? null,
      companyName: insertUser.companyName ?? null,
    };
    this.users.set(id, user);
    return user;
  }

  async createTrip(tripData: Omit<Trip, "id" | "createdAt">): Promise<Trip> {
    const id = randomUUID();
    const trip: Trip = {
      ...tripData,
      id,
      status: tripData.status || "active",
      createdAt: new Date().toISOString(),
    };
    this.trips.set(id, trip);
    return trip;
  }

  async getTripByJoinCode(code: string): Promise<Trip | undefined> {
    const normalized = code.trim().toUpperCase();
    return Array.from(this.trips.values()).find(
      (trip) => trip.joinCode.toUpperCase() === normalized,
    );
  }

  async getTrip(id: string): Promise<Trip | undefined> {
    return this.trips.get(id);
  }

  async getTripsByOrganizer(phone: string): Promise<Trip[]> {
    const normalized = phone.replace(/\D/g, "");
    return Array.from(this.trips.values()).filter((trip) => {
      return trip.organizerPhone.replace(/\D/g, "") === normalized;
    });
  }

  async getAllTrips(): Promise<Trip[]> {
    return Array.from(this.trips.values());
  }

  async updateTrip(id: string, updates: Partial<Trip>): Promise<Trip | undefined> {
    const trip = this.trips.get(id);
    if (!trip) return undefined;
    const updated = { ...trip, ...updates, id: trip.id };
    this.trips.set(id, updated);
    return updated;
  }

  async removeDriverAssignment(tripId: string, assignmentId: string): Promise<Trip | undefined> {
    const trip = this.trips.get(tripId);
    if (!trip) return undefined;
    trip.driverAssignments = trip.driverAssignments.filter((da) => da.id !== assignmentId);
    this.trips.set(tripId, trip);
    return trip;
  }

  async updateDriverAssignment(tripId: string, assignmentId: string, updates: Partial<Trip["driverAssignments"][0]>): Promise<Trip | undefined> {
    const trip = this.trips.get(tripId);
    if (!trip) return undefined;
    const idx = trip.driverAssignments.findIndex((da) => da.id === assignmentId);
    if (idx === -1) return undefined;
    trip.driverAssignments[idx] = { ...trip.driverAssignments[idx], ...updates };
    this.trips.set(tripId, trip);
    return trip;
  }

  async createJoinRequest(reqData: Omit<JoinRequest, "id" | "createdAt" | "status">): Promise<JoinRequest> {
    const id = randomUUID();
    const joinRequest: JoinRequest = {
      ...reqData,
      id,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    this.joinRequests.set(id, joinRequest);
    return joinRequest;
  }

  async getJoinRequestsForTrip(tripId: string): Promise<JoinRequest[]> {
    return Array.from(this.joinRequests.values()).filter(
      (req) => req.tripId === tripId,
    );
  }

  async getJoinRequestsByPhone(phone: string): Promise<JoinRequest[]> {
    const normalized = phone.replace(/\D/g, "");
    return Array.from(this.joinRequests.values()).filter((req) => {
      return req.requesterPhone.replace(/\D/g, "") === normalized;
    });
  }

  async updateJoinRequestStatus(id: string, status: "accepted" | "rejected"): Promise<JoinRequest | undefined> {
    const req = this.joinRequests.get(id);
    if (!req) return undefined;
    req.status = status;
    this.joinRequests.set(id, req);
    return req;
  }

  async deleteTrip(id: string): Promise<boolean> {
    if (!this.trips.has(id)) return false;
    this.trips.delete(id);
    for (const [reqId, req] of this.joinRequests) {
      if (req.tripId === id) this.joinRequests.delete(reqId);
    }
    return true;
  }

  async removeVehicle(tripId: string, vehicleId: string): Promise<Trip | undefined> {
    const trip = this.trips.get(tripId);
    if (!trip) return undefined;
    trip.vehicles = trip.vehicles.filter((v) => v.id !== vehicleId);
    trip.driverAssignments = trip.driverAssignments.filter((da) => da.vehicleId !== vehicleId);
    this.trips.set(tripId, trip);
    return trip;
  }

  async addDriverAssignment(tripId: string, assignment: Omit<Trip["driverAssignments"][0], "id">): Promise<Trip | undefined> {
    const trip = this.trips.get(tripId);
    if (!trip) return undefined;
    const id = "da-" + Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    trip.driverAssignments.push({ ...assignment, id });
    this.trips.set(tripId, trip);
    return trip;
  }

  async addVehicle(tripId: string, vehicle: Omit<Trip["vehicles"][0], "id">): Promise<Trip | undefined> {
    const trip = this.trips.get(tripId);
    if (!trip) return undefined;
    const id = "v-" + Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    trip.vehicles.push({ ...vehicle, id });
    this.trips.set(tripId, trip);
    return trip;
  }

  async updateVehicle(tripId: string, vehicleId: string, updates: Partial<Omit<Trip["vehicles"][0], "id">>): Promise<Trip | undefined> {
    const trip = this.trips.get(tripId);
    if (!trip) return undefined;
    const idx = trip.vehicles.findIndex((v) => v.id === vehicleId);
    if (idx === -1) return undefined;
    trip.vehicles[idx] = { ...trip.vehicles[idx], ...updates };
    this.trips.set(tripId, trip);
    return trip;
  }

  async getJoinRequest(id: string): Promise<JoinRequest | undefined> {
    return this.joinRequests.get(id);
  }

  async skipTripTomorrow(tripId: string): Promise<Trip | undefined> {
    const trip = this.trips.get(tripId);
    if (!trip) return undefined;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split("T")[0];
    if (!trip.skippedDates) trip.skippedDates = [];
    if (!trip.skippedDates.includes(dateStr)) {
      trip.skippedDates.push(dateStr);
    }
    this.trips.set(tripId, trip);
    return trip;
  }

  async skipMeTomorrow(tripId: string, phone: string): Promise<Trip | undefined> {
    const trip = this.trips.get(tripId);
    if (!trip) return undefined;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split("T")[0];
    const normalizedPhone = phone.replace(/\D/g, "");
    if (!trip.skippedUsers) trip.skippedUsers = [];
    const alreadySkipped = trip.skippedUsers.some(
      (s) => s.phone.replace(/\D/g, "") === normalizedPhone && s.date === dateStr
    );
    if (!alreadySkipped) {
      trip.skippedUsers.push({ phone: normalizedPhone, date: dateStr });
    }
    this.trips.set(tripId, trip);
    return trip;
  }

  async leaveTrip(tripId: string, phone: string): Promise<boolean> {
    const normalizedPhone = phone.replace(/\D/g, "");
    let found = false;
    for (const [reqId, req] of this.joinRequests) {
      if (
        req.tripId === tripId &&
        req.requesterPhone.replace(/\D/g, "") === normalizedPhone &&
        req.status === "accepted"
      ) {
        this.joinRequests.delete(reqId);
        found = true;
      }
    }
    return found;
  }

  async getVehiclesByPhone(phone: string): Promise<UserVehicle[]> {
    const normalized = phone.replace(/\D/g, "");
    return Array.from(this.vehicles.values()).filter(
      (v) => v.ownerPhone.replace(/\D/g, "") === normalized
    );
  }

  async createVehicle(vehicleData: Omit<UserVehicle, "id" | "createdAt">): Promise<UserVehicle> {
    const id = randomUUID();
    const vehicle: UserVehicle = {
      ...vehicleData,
      id,
      createdAt: new Date().toISOString(),
    };
    this.vehicles.set(id, vehicle);
    return vehicle;
  }

  async updateVehicleById(id: string, updates: Partial<Omit<UserVehicle, "id" | "createdAt" | "ownerPhone">>): Promise<UserVehicle | undefined> {
    const vehicle = this.vehicles.get(id);
    if (!vehicle) return undefined;
    const updated = { ...vehicle, ...updates, id: vehicle.id, ownerPhone: vehicle.ownerPhone, createdAt: vehicle.createdAt };
    this.vehicles.set(id, updated);
    return updated;
  }

  async deleteVehicleById(id: string): Promise<boolean> {
    if (!this.vehicles.has(id)) return false;
    this.vehicles.delete(id);
    return true;
  }

  async updateUserPassword(phone: string, newPassword: string): Promise<boolean> {
    const user = await this.getUserByPhone(phone);
    if (!user) return false;
    user.password = newPassword;
    this.users.set(user.id, user);
    return true;
  }
}

export const storage = new MemStorage();
