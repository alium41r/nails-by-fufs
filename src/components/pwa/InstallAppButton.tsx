"use client";

import { useRef } from "react";
import { EllipsisVertical, Share, SquarePlus, Smartphone, X } from "lucide-react";

import { promptInstall, usePwa } from "@/lib/pwa";
import { cn } from "@/lib/utils";

export interface InstallAppButtonProps {
  /** The name the app will have on the home screen. */
  appName: string;
  label?: string;
  className?: string;
  /** Extra line under the label, e.g. "Open your studio in one tap". */
  hint?: string;
}

/**
 * "Install the app" — one button that does the right thing on every phone.
 *
 * Android Chrome / Samsung Internet: opens the browser's own install dialog.
 * iPhone: Safari cannot be asked to install, so it shows the two taps needed
 * (Share → Add to Home Screen). Other Android browsers get their menu steps.
 * Hidden on desktop browsers that cannot install, and once installed.
 */
export function InstallAppButton({ appName, label = "Install the app", className, hint }: InstallAppButtonProps) {
  const { canPrompt, isIOS, isAndroid, isStandalone } = usePwa();
  const dialog = useRef<HTMLDialogElement>(null);

  if (isStandalone || (!canPrompt && !isIOS && !isAndroid)) return null;

  const onClick = async () => {
    if (canPrompt) {
      await promptInstall();
      return;
    }
    dialog.current?.showModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "inline-flex min-h-11 items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-2.5 text-left text-foreground transition-colors hover:border-accent/50 hover:text-accent",
          className,
        )}
      >
        <Smartphone className="size-5 shrink-0 text-accent" aria-hidden="true" />
        <span className="flex flex-col">
          <span className="text-sm font-semibold">{label}</span>
          {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
        </span>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="install-app-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-3xl border border-border bg-surface p-0 text-foreground shadow-lift backdrop:bg-black/60 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="install-app-title" className="font-display text-2xl font-light leading-tight">
              Add {appName} to your home screen
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="-mr-2 -mt-1 inline-flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-surface-subtle"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <ol className="flex flex-col gap-3 text-sm">
            {isIOS ? (
              <>
                <Step number={1} icon={<Share className="size-5" aria-hidden="true" />}>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </Step>
                <Step number={2} icon={<SquarePlus className="size-5" aria-hidden="true" />}>
                  Scroll down and tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
                </Step>
              </>
            ) : (
              <>
                <Step number={1} icon={<EllipsisVertical className="size-5" aria-hidden="true" />}>
                  Open your browser&apos;s <strong>menu</strong> (⋮ or ☰).
                </Step>
                <Step number={2} icon={<SquarePlus className="size-5" aria-hidden="true" />}>
                  Tap <strong>Install app</strong> or <strong>Add page to → Home screen</strong>.
                </Step>
              </>
            )}
          </ol>

          <p className="text-xs leading-relaxed text-muted-foreground">
            It opens full-screen like any other app — no app store, nothing to download.
          </p>
        </div>
      </dialog>
    </>
  );
}

function Step({ number, icon, children }: { number: number; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-surface-subtle/70 p-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-subtle text-accent">{icon}</span>
      <span className="leading-snug">
        <span className="sr-only">Step {number}: </span>
        {children}
      </span>
    </li>
  );
}
