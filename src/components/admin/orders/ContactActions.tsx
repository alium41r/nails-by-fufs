import { Mail, Phone } from "lucide-react";

import { adminButtonClass } from "@/components/admin/ui/controls";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import { emailLink, telLink } from "@/lib/admin/message-templates";
import { whatsAppLink } from "@/lib/whatsapp";

/** Call · WhatsApp · Email buttons for whatever contact details the customer gave. */
export function ContactActions({ phone, email, whatsappText }: { phone?: string | null; email?: string | null; whatsappText?: string }) {
  const tel = telLink(phone);
  const wa = whatsAppLink(phone, whatsappText);
  const mail = email ? emailLink(email, "Nails by Fufs", "") ?? null : null;
  if (!tel && !wa && !mail) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {tel && (
        <a href={tel} className={adminButtonClass("secondary", "md")}>
          <Phone className="size-4" aria-hidden="true" /> Call
        </a>
      )}
      {wa && (
        <a href={wa} target="_blank" rel="noreferrer" className={adminButtonClass("whatsapp", "md")}>
          <WhatsAppIcon className="size-4" /> WhatsApp
        </a>
      )}
      {mail && (
        <a href={`mailto:${email}`} className={adminButtonClass("secondary", "md")}>
          <Mail className="size-4" aria-hidden="true" /> Email
        </a>
      )}
    </div>
  );
}
