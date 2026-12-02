"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * The footer's copyright line, with a quiet way into the studio.
 *
 * An installed home-screen app has no address bar, so the owners cannot type
 * `/admin`. Tapping this line five times in quick succession opens the studio
 * sign-in. Customers never discover it by accident, and finding it grants
 * nothing: the sign-in page still accepts only the approved admin accounts.
 */
export function SecretStudioLink({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const taps = useRef<number[]>([]);

  const onTap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((time) => now - time < 2500), now];
    if (taps.current.length >= 5) {
      taps.current = [];
      router.push("/admin");
    }
  };

  return (
    <p onClick={onTap} className="select-none">
      {children}
    </p>
  );
}
