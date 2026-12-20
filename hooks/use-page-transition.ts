import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { entersFromLeft, isRecipeDetailPath } from "@/lib/page-transition";

const slide = {
  duration: 300,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

type HeldPage = {
  node: HTMLElement;
  pathname: string;
};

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

function snapshot(page: HTMLElement, pathname: string): HeldPage {
  const node = page.cloneNode(true) as HTMLElement;
  node.removeAttribute("id");
  node.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
  node.setAttribute("inert", "");
  node.setAttribute("aria-hidden", "true");
  node.style.transform = `translateY(${-window.scrollY}px)`;
  return { node, pathname };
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

      pending.current = snapshot(page, nextPath);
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
    let outgoing =
      held && layer && held.pathname === normalizePath(pathname) ? held : null;

    if (!page?.animate || prefersReducedMotion()) return;

    let animation: Animation | undefined;
    let observer: MutationObserver | undefined;
    const clear = () => {
      if (!layer || !outgoing || outgoing.node.parentElement !== layer) return;
      layer.replaceChildren();
      layer.style.height = "0px";
      layer.style.top = "0px";
    };
    const animate = () => {
      if (prefersReducedMotion()) return;

      if (outgoing && layer) {
        layer.style.top = `${window.scrollY}px`;
        layer.style.height = `${window.innerHeight}px`;
        layer.replaceChildren(outgoing.node);
      }

      const offset = fromLeft ? "-100%" : "100%";
      animation = page.animate(
        [{ transform: `translateX(${offset})` }, { transform: "none" }],
        slide
      );
      animation.finished.then(clear, clear);
    };

    // A cold recipe visit initially renders a loader, not the recipe. Wait
    // for that state to resolve so the actual details get the entrance slide.
    const loadingRecipe = () => page.querySelector("[data-recipe-loading]");
    if (isRecipeDetailPath(pathname) && loadingRecipe()) {
      // Keep the visible loading view underneath the slide instead of flashing
      // the previous list back onto the screen after a slow network request.
      outgoing = snapshot(page, normalizePath(pathname));
      observer = new MutationObserver(() => {
        if (loadingRecipe()) return;
        observer?.disconnect();
        animate();
      });
      observer.observe(page, { childList: true, subtree: true });
    } else {
      animate();
    }

    return () => {
      observer?.disconnect();
      animation?.cancel();
      clear();
    };
  }, [pathname]);

  return { content, hold };
}
