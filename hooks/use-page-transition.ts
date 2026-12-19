import { useEffect, useLayoutEffect, useRef } from "react";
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

const slide = {
  duration: 300,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

type HeldPage = {
  node: HTMLElement;
  pathname: string;
};

function entersFromLeft(from: string, to: string, lastPath: string | null) {
  const previous = navigationOrder.get(from);
  const next = navigationOrder.get(to);
  if (previous !== undefined && next !== undefined) return next < previous;

  // Returning from a detail page to its list or Home.
  const depth = (path: string) => path.split("/").filter(Boolean).length;
  return to === lastPath || depth(to) < depth(from);
}

function normalizePath(pathname: string) {
  let path = pathname;
  try {
    path = decodeURI(pathname);
  } catch {
    path = pathname;
  }
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function destinationPath(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return null;

  const target = event.target;
  if (!(target instanceof Element)) return null;
  const anchor = target.closest("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download")) return null;

  let url: URL;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;

  const next = normalizePath(url.pathname);
  if (next === normalizePath(window.location.pathname)) return null;
  return next;
}

export function usePageTransition() {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const lastPath = useRef<string | null>(null);
  const content = useRef<HTMLDivElement>(null);
  const hold = useRef<HTMLDivElement>(null);
  // Next replaces the page before this effect runs, so the outgoing view has
  // to be cloned while it is still on screen.
  const pending = useRef<HeldPage | null>(null);

  useEffect(() => {
    const remember = (nextPath: string) => {
      if (prefersReducedMotion()) return;
      const page = content.current;
      if (!page) return;

      const node = page.cloneNode(true) as HTMLElement;
      node.removeAttribute("id");
      node.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
      node.setAttribute("inert", "");
      node.setAttribute("aria-hidden", "true");
      node.style.transform = `translateY(${-window.scrollY}px)`;
      pending.current = { node, pathname: nextPath };
    };

    const onClick = (event: MouseEvent) => {
      const nextPath = destinationPath(event);
      if (nextPath) remember(nextPath);
    };

    const onPopState = () => {
      const nextPath = normalizePath(window.location.pathname);
      if (nextPath === normalizePath(previousPath.current)) return;
      remember(nextPath);
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  useLayoutEffect(() => {
    const from = previousPath.current;
    if (from === pathname) return;
    const fromLeft = entersFromLeft(from, pathname, lastPath.current);
    lastPath.current = from;
    previousPath.current = pathname;

    const held = pending.current;
    pending.current = null;
    const page = content.current;
    const layer = hold.current;
    const outgoing =
      held && layer && held.pathname === normalizePath(pathname) ? held : null;

    if (!page?.animate || prefersReducedMotion()) return;

    if (outgoing && layer) {
      layer.style.top = `${window.scrollY}px`;
      layer.style.height = `${window.innerHeight}px`;
      layer.replaceChildren(outgoing.node);
    }

    const offset = fromLeft ? "-100%" : "100%";
    const animation = page.animate(
      [{ transform: `translateX(${offset})` }, { transform: "none" }],
      slide
    );

    const clear = () => {
      if (!layer || !outgoing || outgoing.node.parentElement !== layer) return;
      layer.replaceChildren();
      layer.style.height = "0px";
      layer.style.top = "0px";
    };
    animation.finished.then(clear, clear);
    return () => {
      animation.cancel();
      clear();
    };
  }, [pathname]);

  return { content, hold };
}
