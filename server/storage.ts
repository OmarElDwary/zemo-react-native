import { type User, type InsertUser } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;

  constructor() {
    this.users = new Map();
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
}

export const storage = new MemStorage();
