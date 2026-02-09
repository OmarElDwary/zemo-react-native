import { type User, type InsertUser } from "@shared/schema";
import { randomUUID } from "crypto";

export interface Trip {
  id: string;
  name: string;
  type: "one-way" | "round-trip";
  pickupHub: string;
  dropoffHub: string;
  stopPoints: Array<{
    id: string;
    name: string;
    type: "pickup" | "dropoff" | "rest";
    riderFirstName: string;
    riderLastName: string;
    riderPhone: string;
    order: number;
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
  scheduleDate: string;
  scheduleTime: string;
  endTime: string;
  returnTime: string;
  returnEndTime: string;
  joinCode: string;
  organizerPhone: string;
  organizerName: string;
  status: "active" | "completed";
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

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  createTrip(trip: Omit<Trip, "id" | "createdAt">): Promise<Trip>;
  getTripByJoinCode(code: string): Promise<Trip | undefined>;
  getTrip(id: string): Promise<Trip | undefined>;
  getTripsByOrganizer(phone: string): Promise<Trip[]>;

  getAllTrips(): Promise<Trip[]>;
  createJoinRequest(req: Omit<JoinRequest, "id" | "createdAt" | "status">): Promise<JoinRequest>;
  getJoinRequestsForTrip(tripId: string): Promise<JoinRequest[]>;
  getJoinRequestsByPhone(phone: string): Promise<JoinRequest[]>;
  updateJoinRequestStatus(id: string, status: "accepted" | "rejected"): Promise<JoinRequest | undefined>;
  getJoinRequest(id: string): Promise<JoinRequest | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private trips: Map<string, Trip>;
  private joinRequests: Map<string, JoinRequest>;

  constructor() {
    this.users = new Map();
    this.trips = new Map();
    this.joinRequests = new Map();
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
    const user: User = { ...insertUser, id, phone: insertUser.phone ?? null, firstName: insertUser.firstName ?? null, lastName: insertUser.lastName ?? null };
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

  async getJoinRequest(id: string): Promise<JoinRequest | undefined> {
    return this.joinRequests.get(id);
  }
}

export const storage = new MemStorage();
