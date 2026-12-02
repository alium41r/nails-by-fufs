import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/ui/BrandIcons";

import { Container } from "./Container";
import { FOOTER_NAV } from "@/config/navigation";
import { StudioContent } from "@/components/studio/StudioContent";
import {
  instagramUrlFor,
  whatsAppNumberFor,
  type NewsletterContent,
  type SiteContact,
  type SiteIdentity,
  type SocialLink,
} from "@/lib/site-content-schema";
import { whatsAppLink } from "@/lib/whatsapp";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { SecretStudioLink } from "./SecretStudioLink";

export interface FooterProps {
  identity: SiteIdentity;
  contact: SiteContact;
  socials: SocialLink[];
  newsletter: NewsletterContent;
}

/**
 * The storefront footer: the studio's direct lines first (WhatsApp, phone,
 * email, Instagram, where she is), then four short link columns.
 */
export function Footer({ identity, contact, socials, newsletter }: FooterProps) {
  const chat = whatsAppLink(whatsAppNumberFor(contact), "Hi Fufs! I have a question.");
  const instagram = instagramUrlFor(contact);
  // Social links still pointing at a platform's home page are placeholders, not profiles.
  const visibleSocials = socials.filter(
    (social) =>
      social.enabled &&
      !/^https?:\/\/(www\.)?(instagram|tiktok|pinterest)\.com\/?$/i.test(social.href) &&
      !(instagram && /instagram\.com/i.test(social.href)),
  );
  const subject = newsletter.emailSubject || "Studio release updates";

  return (
    <footer className="mt-auto w-full border-t border-border bg-surface/80">
      <Container size="wide" className="py-14 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="flex flex-col gap-2">
              <Link href="/" className="w-fit font-display text-3xl font-light tracking-[0.2em] text-foreground">
                {identity.name.toUpperCase()}
              </Link>
              <span className="eyebrow text-accent">{identity.footerTagline}</span>
            </div>

            <StudioContent
              as="div"
              target={{ key: "site.newsletter", field: "description", label: "Footer copy" }}
              className="max-w-sm text-sm leading-relaxed text-muted-foreground"
            >
              {newsletter.description}
            </StudioContent>

            <ul className="flex flex-col gap-2.5 text-sm">
              {chat && (
                <li>
                  <a href={chat} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 text-foreground hover:text-accent">
                    <WhatsAppIcon className="size-4 text-accent" />
                    WhatsApp {whatsAppNumberFor(contact)}
                  </a>
                </li>
              )}
              <li>
                <a href={`mailto:${contact.email}?subject=${encodeURIComponent(subject)}`} className="inline-flex items-center gap-2.5 text-foreground hover:text-accent">
                  <Mail className="size-4 text-accent" aria-hidden="true" />
                  {contact.email}
                </a>
              </li>
              {contact.phone && (
                <li>
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-2.5 text-foreground hover:text-accent">
                    <Phone className="size-4 text-accent" aria-hidden="true" />
                    Call {contact.phone}
                  </a>
                </li>
              )}
              {instagram && (
                <li>
                  <a href={instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 text-foreground hover:text-accent">
                    <InstagramIcon className="size-4 text-accent" />
                    Instagram
                  </a>
                </li>
              )}
              {contact.addressLines.length > 0 && (
                <li className="inline-flex items-center gap-2.5 text-muted-foreground">
                  <MapPin className="size-4 text-accent" aria-hidden="true" />
                  {contact.addressLines.join(", ")}
                </li>
              )}
            </ul>

            <InstallAppButton
              appName={identity.name}
              label="Get the app"
              hint="Add the shop to your home screen"
              className="w-fit"
            />
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:col-span-7">
            {FOOTER_NAV.map((section) => (
              <div key={section.title} className="flex flex-col gap-4">
                <span className="eyebrow text-foreground">{section.title}</span>
                <ul className="flex flex-col gap-2.5 text-sm">
                  {section.items.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className="text-muted-foreground transition-colors hover:text-accent">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 text-xs text-muted-foreground sm:flex-row">
          <SecretStudioLink>© {new Date().getFullYear()} {identity.name}. Handmade in Lahore.</SecretStudioLink>
          {visibleSocials.length > 0 && (
            <div className="flex items-center gap-5">
              {visibleSocials.map((social) => (
                <a
                  key={social.key}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] uppercase tracking-[0.16em] hover:text-foreground"
                >
                  {social.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </Container>
    </footer>
  );
}
