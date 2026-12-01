import "server-only";

import { APPOINTMENT_SERVICES } from "@/data/appointment";
import { AVAILABLE_LENGTHS, AVAILABLE_SHAPES } from "@/data/custom-order";
import { getPrisma } from "@/lib/prisma/db";
import {
  contactMatches,
  idMatchesReference,
  isTrackingToken,
  referenceIdRange,
  type ContactProof,
  type TrackKind,
} from "@/lib/tracking";
import { firstName, shortReference } from "@/lib/whatsapp";

/**
 * Public, token-scoped reads for the tracking pages.
 *
 * The Prisma connection bypasses RLS, so every query here filters explicitly
 * by the private token and selects only what a customer may see about their
 * own request: first name and city, never the full address, phone, email or
 * the studio's private note.
 */

export interface TrackedOrder {
  kind: "order";
  reference: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  firstName: string;
  city: string | null;
  items: {
    id: string;
    name: string;
    sizeLabel: string;
    length: string;
    quantity: number;
    lineTotalMinor: number | null;
  }[];
  totalQuantity: number;
  totalMinor: number | null;
  courierName: string | null;
  trackingNumber: string | null;
  shippedAt: Date | null;
}

export interface TrackedCustom {
  kind: "custom";
  reference: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  firstName: string;
  shape: string;
  length: string;
  size: string | null;
  idea: string;
  eventDate: string | null;
}

export interface TrackedBooking {
  kind: "booking";
  reference: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  firstName: string;
  service: string;
  /** "YYYY-MM-DD" (Lahore calendar date). */
  date: string;
  /** "HH:mm" */
  time: string;
}

export type TrackedRequest = TrackedOrder | TrackedCustom | TrackedBooking;

const IDEA_PREVIEW_LENGTH = 240;

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function clip(text: string, max: number): string {
  const trimmed = text.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max - 1).trimEnd()}…` : trimmed;
}

export async function getTrackedOrder(token: string): Promise<TrackedOrder | null> {
  if (!isTrackingToken(token)) return null;
  const order = await getPrisma().orders.findUnique({
    where: { order_token: token.toLowerCase() },
    select: {
      id: true,
      status: true,
      created_at: true,
      updated_at: true,
      status_updated_at: true,
      customer_name: true,
      shipping_city: true,
      total_minor: true,
      courier_name: true,
      tracking_number: true,
      shipped_at: true,
      order_items: {
        select: {
          id: true,
          product_name: true,
          selected_size_label: true,
          selected_length: true,
          quantity: true,
          line_total_minor: true,
        },
        orderBy: { created_at: "asc" },
      },
    },
  });
  if (!order) return null;

  return {
    kind: "order",
    reference: shortReference(order.id),
    status: order.status,
    createdAt: order.created_at,
    updatedAt: order.status_updated_at ?? order.updated_at,
    firstName: firstName(order.customer_name),
    city: order.shipping_city,
    items: order.order_items.map((item) => ({
      id: item.id,
      name: item.product_name,
      sizeLabel: item.selected_size_label,
      length: item.selected_length,
      quantity: item.quantity,
      lineTotalMinor: item.line_total_minor,
    })),
    totalQuantity: order.order_items.reduce((sum, item) => sum + item.quantity, 0),
    totalMinor: order.total_minor,
    courierName: order.courier_name,
    trackingNumber: order.tracking_number,
    shippedAt: order.shipped_at,
  };
}

export async function getTrackedCustom(token: string): Promise<TrackedCustom | null> {
  if (!isTrackingToken(token)) return null;
  const request = await getPrisma().custom_order_requests.findUnique({
    where: { submission_token: token.toLowerCase() },
    select: {
      id: true,
      status: true,
      created_at: true,
      updated_at: true,
      status_updated_at: true,
      name: true,
      shape: true,
      length: true,
      standard_size: true,
      sizing_preference: true,
      concept_description: true,
      event_date: true,
    },
  });
  if (!request) return null;

  return {
    kind: "custom",
    reference: shortReference(request.id),
    status: request.status,
    createdAt: request.created_at,
    updatedAt: request.status_updated_at ?? request.updated_at,
    firstName: firstName(request.name),
    shape: AVAILABLE_SHAPES.find((option) => option.id === request.shape)?.name ?? request.shape,
    length: AVAILABLE_LENGTHS.find((option) => option.id === request.length)?.name ?? request.length,
    size:
      request.standard_size ??
      (request.sizing_preference === "custom_measurements"
        ? "Your measurements"
        : request.sizing_preference === "kit_first"
          ? "Sizing kit first"
          : null),
    idea: clip(request.concept_description, IDEA_PREVIEW_LENGTH),
    eventDate: request.event_date,
  };
}

export async function getTrackedBooking(token: string): Promise<TrackedBooking | null> {
  if (!isTrackingToken(token)) return null;
  const booking = await getPrisma().appointment_requests.findUnique({
    where: { request_token: token.toLowerCase() },
    select: {
      id: true,
      status: true,
      created_at: true,
      updated_at: true,
      status_updated_at: true,
      name: true,
      service_type: true,
      preferred_date: true,
      preferred_time: true,
    },
  });
  if (!booking) return null;

  return {
    kind: "booking",
    reference: shortReference(booking.id),
    status: booking.status,
    createdAt: booking.created_at,
    updatedAt: booking.status_updated_at ?? booking.updated_at,
    firstName: firstName(booking.name),
    service: APPOINTMENT_SERVICES.find((service) => service.id === booking.service_type)?.name ?? "Studio appointment",
    date: dateOnly(booking.preferred_date),
    time: booking.preferred_time,
  };
}

export function getTrackedRequest(kind: TrackKind, token: string): Promise<TrackedRequest | null> {
  switch (kind) {
    case "order":
      return getTrackedOrder(token);
    case "custom":
      return getTrackedCustom(token);
    case "booking":
      return getTrackedBooking(token);
  }
}

/**
 * Finds the request a reference + contact detail belongs to.
 *
 * Looks across orders, custom requests and bookings. Both halves must match;
 * the caller shows one generic message on a miss so a reference alone reveals
 * nothing. Only a handful of rows can share an 8-character prefix, so each
 * table read is bounded.
 */
export async function findRequestByReference(
  reference: string,
  proof: ContactProof,
): Promise<{ kind: TrackKind; token: string } | null> {
  const db = getPrisma();
  const id = referenceIdRange(reference);

  const [orders, customs, bookings] = await Promise.all([
    db.orders.findMany({
      where: { id },
      select: { id: true, order_token: true, customer_phone: true, customer_email: true },
      take: 5,
    }),
    proof.type === "email"
      ? db.custom_order_requests.findMany({
          where: { id },
          select: { id: true, submission_token: true, email: true },
          take: 5,
        })
      : Promise.resolve([]),
    db.appointment_requests.findMany({
      where: { id },
      select: { id: true, request_token: true, phone: true, email: true },
      take: 5,
    }),
  ]);

  const order = orders.find(
    (row) =>
      idMatchesReference(row.id, reference) &&
      contactMatches(proof, { phone: row.customer_phone, email: row.customer_email }),
  );
  if (order) return { kind: "order", token: order.order_token };

  const custom = customs.find(
    (row) => idMatchesReference(row.id, reference) && contactMatches(proof, { email: row.email }),
  );
  if (custom) return { kind: "custom", token: custom.submission_token };

  const booking = bookings.find(
    (row) =>
      idMatchesReference(row.id, reference) && contactMatches(proof, { phone: row.phone, email: row.email }),
  );
  if (booking) return { kind: "booking", token: booking.request_token };

  return null;
}
