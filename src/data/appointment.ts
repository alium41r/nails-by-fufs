/**
 * Appointment booking — the shared form contract.
 *
 * The field names on `AppointmentFormState` are the payload the server action
 * accepts. Opening hours, appointment length and open times are owner-managed
 * (`studio.booking`, see `src/lib/booking.ts`) — nothing here hardcodes them.
 */

import type { DayAvailability } from "@/lib/booking";

export type AppointmentServiceId = "builder_gel" | "gel_x" | "undecided";

/** Ids that are no longer offered but may still be on older bookings. */
type RetiredServiceId = "fufs_set" | "own_set";

export interface AppointmentServiceOption {
  id: AppointmentServiceId;
  name: string;
  /** A two-or-three word label for dense admin rows. */
  shortName: string;
  description: string;
}

/** Appointment types. Descriptions deliberately contain no price or duration. */
export const APPOINTMENT_SERVICES: AppointmentServiceOption[] = [
  {
    id: "builder_gel",
    name: "Builder gel set",
    shortName: "Builder gel",
    description: "Builder gel on your natural nails for strength and structure, so they grow longer without breaking.",
  },
  {
    id: "gel_x",
    name: "Gel-X extensions",
    shortName: "Gel-X",
    description: "Soft gel tips for instant length and shape, shaped and finished to the look you want.",
  },
  {
    id: "undecided",
    name: "Not sure yet",
    shortName: "Not sure yet",
    description: "Come in, see the sets and decide together.",
  },
];

/** Labels for bookings made before the current options, so history still reads well. */
const RETIRED_SERVICES: Record<RetiredServiceId, { name: string; shortName: string }> = {
  fufs_set: { name: "A set from Nails by Fufs", shortName: "Studio set" },
  own_set: { name: "A set I already own", shortName: "Own set" },
};

/** The customer-facing or short label for a stored service id. */
export function serviceName(id: string, variant: "name" | "shortName" = "name"): string {
  const current = APPOINTMENT_SERVICES.find((service) => service.id === id);
  if (current) return current[variant];
  return RETIRED_SERVICES[id as RetiredServiceId]?.[variant] ?? id;
}

export interface AppointmentFormState {
  name: string;
  phone: string;
  email: string;
  serviceType: AppointmentServiceId | "";
  /** YYYY-MM-DD — always one of the offered days. */
  preferredDate: string;
  /** 24h HH:mm — always one of the offered times. */
  preferredTime: string;
  /** Kept for the stored contract; the page no longer asks for it. */
  alternateDate: string;
  /** Which set / design they want, if known. */
  setDetails: string;
  notes: string;
}

export const INITIAL_APPOINTMENT_STATE: AppointmentFormState = {
  name: "",
  phone: "",
  email: "",
  serviceType: "",
  preferredDate: "",
  preferredTime: "",
  alternateDate: "",
  setDetails: "",
  notes: "",
};

export type AppointmentResult =
  | { ok: true; id: string; token: string; reference: string }
  | {
      ok: false;
      errors: Partial<Record<keyof AppointmentFormState | "form", string>>;
      /** Fresh open times, sent when the chosen time was no longer free. */
      availability?: DayAvailability[];
    };
