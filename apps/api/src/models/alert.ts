export const alertStatuses = ["pending", "sent", "failed"] as const;

export type AlertStatus = (typeof alertStatuses)[number];

export interface Alert {
  id: string;
  userId: string;
  contactId: string;
  contactName: string;
  contactPhone: string;
  dayKey: string;
  status: AlertStatus;
  channel: "sms";
  createdAt: Date;
}

export function dayKeyFor(at: Date): string {
  const year = at.getFullYear();
  const month = String(at.getMonth() + 1).padStart(2, "0");
  const day = String(at.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createAlert(input: {
  userId: string;
  contactId: string;
  contactName: string;
  contactPhone: string;
  dayKey: string;
  id?: string;
}): Alert {
  if (!input.userId.trim()) {
    throw new Error("userId is required");
  }
  if (!input.contactId.trim()) {
    throw new Error("contactId is required");
  }

  return {
    id: input.id ?? crypto.randomUUID(),
    userId: input.userId,
    contactId: input.contactId,
    contactName: input.contactName,
    contactPhone: input.contactPhone,
    dayKey: input.dayKey,
    status: "pending",
    channel: "sms",
    createdAt: new Date(),
  };
}
