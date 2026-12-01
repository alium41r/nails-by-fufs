import React from "react";
import type { Metadata } from "next";
import { CalendarClock } from "lucide-react";

import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import { BookingFlow } from "@/components/appointment/BookingFlow";
import { availabilityCalendar, type DayAvailability } from "@/lib/booking";
import { getSiteContent } from "@/lib/site-content";
import { whatsAppNumberFor } from "@/lib/site-content-schema";
import { whatsAppLink } from "@/lib/whatsapp";
import { loadTakenSlots } from "./availability";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book an Appointment — In-Person Nail Application | Nails by Fufs",
  description:
    "Pick an open time and request an in-person press-on nail application with Fufs at her studio in Lahore. Appointments are confirmed by the studio on WhatsApp.",
};

/**
 * The booking page: real open times from the owner's opening hours, minus the
 * times already confirmed. Only dates and times are read for that — nothing
 * about other customers reaches this page.
 */
export default async function BookAppointmentPage() {
  const { booking, contact } = await getSiteContent();
  const whatsapp = whatsAppNumberFor(contact);
  const chat = whatsAppLink(whatsapp, "Hi Fufs! I'd like to book an appointment.");

  let days: DayAvailability[] | null = null;
  if (booking.enabled) {
    try {
      days = availabilityCalendar(booking, await loadTakenSlots());
    } catch {
      days = null;
    }
  }

  return (
    <Shell>
      <div className="bg-background py-8 sm:py-12 lg:py-16">
        <Container size="wide">
          <div className="flex flex-col gap-8 sm:gap-12">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Book an appointment" }]} />

            {days ? (
              <BookingFlow
                initialDays={days}
                slotMinutes={booking.slotMinutes}
                location={booking.location}
                note={booking.note}
                minNoticeHours={booking.minNoticeHours}
                maxDaysAhead={booking.maxDaysAhead}
                whatsapp={whatsapp}
              />
            ) : (
              <div className="card mx-auto flex w-full max-w-xl flex-col items-start gap-5 p-6 animate-rise sm:p-10">
                <span className="grid size-12 place-items-center rounded-full bg-accent-subtle text-accent">
                  <CalendarClock className="size-6" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-2">
                  <h1 className="font-display text-3xl font-light tracking-tight text-balance text-foreground sm:text-4xl">
                    {booking.enabled ? "Booking is unavailable just now" : "Booking is paused"}
                  </h1>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {booking.enabled
                      ? "The calendar could not be loaded. Please try again in a moment, or message the studio on WhatsApp."
                      : "Online booking is taking a short break. Message Fufs on WhatsApp and she'll find you a time."}
                  </p>
                </div>
                {chat && (
                  <Button href={chat} variant="accent" size="lg" fullWidth leftIcon={<WhatsAppIcon className="size-4" />}>
                    Message us on WhatsApp
                  </Button>
                )}
              </div>
            )}
          </div>
        </Container>
      </div>
    </Shell>
  );
}
