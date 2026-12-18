import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Left-to-right order in the cookbook navigation, including guest alternatives.
const navigationOrder = new Map([
  ["/", 0],
  ["/my-recipes", 1],
  ["/search", 1],
  ["/add", 2],
  ["/collections", 3],
  ["/profile", 4],
  ["/auth/signin", 4],
]);

function entersFromLeft(from: string, to: string, lastPath: string | null) {
  const previous = navigationOrder.get(from);
  const next = navigationOrder.get(to);
  if (previous !== undefined && next !== undefined) return next < previous;

  // Returning from a detail page to its list or Home.
  const depth = (path: string) => path.split("/").filter(Boolean).length;
  return to === lastPath || depth(to) < depth(from);
}

export function usePageTransition() {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const lastPath = useRef<string | null>(null);
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const from = previousPath.current;
    if (from === pathname) return;
    const fromLeft = entersFromLeft(from, pathname, lastPath.current);
    lastPath.current = from;
    previousPath.current = pathname;
    const page = content.current;
    if (!page?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const offset = fromLeft ? "-100%" : "100%";
    const animation = page.animate(
      [
        { transform: `translateX(${offset})`, opacity: 0.8 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
    return () => animation.cancel();
  }, [pathname]);

  return content;
}
