import { createUser, type User } from "../models/user.js";
import {
  createCheckInWindow,
  type CheckInWindow,
} from "../models/check-in-window.js";
import { createContact, type Contact } from "../models/contact.js";
import { createCheckIn, type CheckIn } from "../models/check-in.js";
import {
  createAlert,
  dayKeyFor,
  type Alert,
} from "../models/alert.js";

export type MissedEvaluation =
  | { status: "waiting"; reason: string }
  | { status: "ok"; checkedInAt: string }
  | { status: "missed"; alerts: Alert[] };

export class ImOkayStore {
  private readonly users = new Map<string, User>();
  private readonly windows = new Map<string, CheckInWindow>();
  private readonly contacts = new Map<string, Contact[]>();
  private readonly checkIns = new Map<string, CheckIn[]>();
  private readonly alerts = new Map<string, Alert[]>();

  createUser(displayName: string): User {
    const user = createUser({ displayName });
    this.users.set(user.id, user);
    this.contacts.set(user.id, []);
    this.checkIns.set(user.id, []);
    this.alerts.set(user.id, []);
    return user;
  }

  getUser(id: string): User | undefined {
    return this.users.get(id);
  }

  setWindow(
    userId: string,
    hours: {
      startHour: number;
      startMinute: number;
      endHour: number;
      endMinute: number;
    },
  ): CheckInWindow {
    if (!this.users.has(userId)) {
      throw new Error("user not found");
    }
    const window = createCheckInWindow({ userId, ...hours });
    this.windows.set(userId, window);
    return window;
  }

  getWindow(userId: string): CheckInWindow | undefined {
    return this.windows.get(userId);
  }

  addContact(userId: string, name: string, phone: string): Contact {
    if (!this.users.has(userId)) {
      throw new Error("user not found");
    }
    const contact = createContact({ userId, name, phone });
    this.contacts.get(userId)!.push(contact);
    return contact;
  }

  listContacts(userId: string): Contact[] {
    return [...(this.contacts.get(userId) ?? [])];
  }

  checkIn(userId: string, at = new Date()): CheckIn {
    if (!this.users.has(userId)) {
      throw new Error("user not found");
    }
    const record = createCheckIn({ userId, checkedInAt: at });
    this.checkIns.get(userId)!.push(record);
    return record;
  }

  listCheckIns(userId: string): CheckIn[] {
    return [...(this.checkIns.get(userId) ?? [])];
  }

  listAlerts(userId: string): Alert[] {
    return [...(this.alerts.get(userId) ?? [])];
  }

  evaluateMissed(userId: string, at = new Date()): MissedEvaluation {
    if (!this.users.has(userId)) {
      throw new Error("user not found");
    }
    const window = this.windows.get(userId);
    if (!window) {
      throw new Error("window not found");
    }

    const endMinutes = window.endHour * 60 + window.endMinute;
    const nowMinutes = at.getHours() * 60 + at.getMinutes();
    if (nowMinutes < endMinutes) {
      return {
        status: "waiting",
        reason: "check-in window is still open",
      };
    }

    const dayKey = dayKeyFor(at);
    const checkedInToday = this.listCheckIns(userId).find((entry) => {
      return dayKeyFor(entry.checkedInAt) === dayKey;
    });
    if (checkedInToday) {
      return {
        status: "ok",
        checkedInAt: checkedInToday.checkedInAt.toISOString(),
      };
    }

    const existing = this.listAlerts(userId).filter(
      (alert) => alert.dayKey === dayKey,
    );
    if (existing.length > 0) {
      return { status: "missed", alerts: existing };
    }

    const contacts = this.listContacts(userId);
    if (contacts.length === 0) {
      throw new Error("add a contact before evaluating a missed check-in");
    }

    const created = contacts.map((contact) => {
      const alert = createAlert({
        userId,
        contactId: contact.id,
        contactName: contact.name,
        contactPhone: contact.phone,
        dayKey,
      });
      // Stub delivery: mark sent immediately so the API surface is complete.
      alert.status = "sent";
      return alert;
    });
    this.alerts.get(userId)!.push(...created);
    return { status: "missed", alerts: created };
  }
}

export function serializeUser(user: User) {
  return {
    id: user.id,
    displayName: user.displayName,
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeCheckIn(checkIn: CheckIn) {
  return {
    id: checkIn.id,
    userId: checkIn.userId,
    checkedInAt: checkIn.checkedInAt.toISOString(),
  };
}

export function serializeAlert(alert: Alert) {
  return {
    id: alert.id,
    userId: alert.userId,
    contactId: alert.contactId,
    contactName: alert.contactName,
    contactPhone: alert.contactPhone,
    dayKey: alert.dayKey,
    status: alert.status,
    channel: alert.channel,
    createdAt: alert.createdAt.toISOString(),
  };
}
