/**
 * Appointment booking — the shared form contract.
 *
 * The field names on `AppointmentFormState` are the payload the server action
 * accepts. Opening hours, appointment length and open times are owner-managed
 * (`studio.booking`, see `src/lib/booking.ts`) — nothing here hardcodes them.
 */

import type { DayAvailability } from "@/lib/booking";

export type AppointmentServiceId = "own_set" | "fufs_set" | "undecided";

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
    id: "fufs_set",
    name: "A set from Nails by Fufs",
    shortName: "Studio set",
    description: "Pick a set from the shop (or a custom one) and have it fitted and applied.",
  },
  {
    id: "own_set",
    name: "A set I already own",
    shortName: "Own set",
    description: "Bring your own press-ons and have them applied properly.",
  },
  {
    id: "undecided",
    name: "Not sure yet",
    shortName: "Not sure yet",
    description: "Come in, see the sets and decide together.",
  },
];

/** The customer-facing or short label for a stored service id. */
export function serviceName(id: string, variant: "name" | "shortName" = "name"): string {
  return APPOINTMENT_SERVICES.find((service) => service.id === id)?.[variant] ?? id;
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
