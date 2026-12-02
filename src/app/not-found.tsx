import Link from "next/link";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { HelpCircle, Package, Ruler, ShoppingBag } from "lucide-react";
import { PageText } from "@/components/studio/InlineEdit";

const LINKS = [
  { href: "/shop", label: "Shop all sets", icon: ShoppingBag },
  { href: "/size-guide", label: "Find my size", icon: Ruler },
  { href: "/track", label: "Track my order", icon: Package },
  { href: "/faq", label: "Help & FAQ", icon: HelpCircle },
];

export default function NotFound() {
  return (
    <Shell>
      <Container size="default">
        <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center gap-5 py-16 text-center animate-rise">
          <span className="font-display text-7xl font-light text-accent/70 sm:text-8xl" aria-hidden="true">
            404
          </span>
          <h1 className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl"><PageText id="notfound.title" label="Title">
            We couldn&apos;t find that page
          </PageText></h1>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="notfound.text" label="Text">
            The link may be old, or that set may no longer be available. Here are a few places to start instead.
          </PageText></p>
          <div className="pt-2">
            <Button href="/" variant="primary" size="md"><PageText id="notfound.button" label="Button">
              Back to home
            </PageText></Button>
          </div>
          <ul className="grid w-full grid-cols-2 gap-3 pt-6">
            {LINKS.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-surface px-4 text-left text-sm text-foreground transition-[border-color,box-shadow] hover:border-accent/50 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Icon className="size-4 shrink-0 text-accent" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Shell>
  );
}
