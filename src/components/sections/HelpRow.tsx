import React from "react";
import Link from "next/link";
import { ArrowUpRight, PackageSearch, Ruler } from "lucide-react";

import { Container } from "@/components/layout/Container";
import { PageText } from "@/components/studio/InlineEdit";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import { whatsAppLink } from "@/lib/whatsapp";

/**
 * The homepage's last band: the three things a customer may still need after
 * seeing the sets, the custom option and booking — their size, their order's
 * progress and a person to ask. Each appears once on the page, here.
 */
export function HelpRow({ whatsapp }: { whatsapp?: string }) {
  const chat = whatsapp ? whatsAppLink(whatsapp, "Hi Fufs! I have a question about press-ons.") : null;
  const items = [
    {
      id: "size",
      href: "/size-guide",
      icon: <Ruler className="size-5" aria-hidden="true" />,
      title: "Find your size",
      description: "Measure your nails on your phone in two minutes.",
      external: false,
    },
    {
      id: "track",
      href: "/track",
      icon: <PackageSearch className="size-5" aria-hidden="true" />,
      title: "Track your order",
      description: "See where your set is, from made to delivered.",
      external: false,
    },
    {
      id: chat ? "chat" : "contact",
      href: chat ?? "/contact",
      icon: <WhatsAppIcon className="size-5" />,
      title: "Questions?",
      description: chat ? "Message Fufs on WhatsApp." : "Send Fufs a message.",
      external: Boolean(chat),
    },
  ];

  return (
    <section aria-labelledby="help-heading" className="pb-16 pt-4 sm:pb-24">
      <Container size="wide">
        <h2 id="help-heading" className="sr-only">Need a hand?</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {items.map((item) => {
            const inner = (
              <>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-subtle text-accent transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                  {item.icon}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <PageText id={`home.help.${item.id}.title`} label="Card title" className="font-display text-xl font-light leading-tight text-foreground">{item.title}</PageText>
                  <PageText id={`home.help.${item.id}.text`} label="Card text" className="text-sm leading-relaxed text-muted-foreground">{item.description}</PageText>
                </span>
                <ArrowUpRight
                  className="size-4 shrink-0 text-accent transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </>
            );
            const className =
              "group card-soft flex h-full items-center gap-4 p-5 transition-[border-color,background-color,box-shadow] duration-300 hover:border-accent/50 hover:bg-surface hover:shadow-soft";
            return (
              <li key={item.id}>
                {item.external ? (
                  <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>
                    {inner}
                  </a>
                ) : (
                  <Link href={item.href} className={className}>
                    {inner}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
