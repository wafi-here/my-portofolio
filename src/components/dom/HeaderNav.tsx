"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";

const NAV_ITEMS = [
  { label: "Work", href: "/#work", index: "01" },
  { label: "Capabilities", href: "/#capabilities", index: "02" },
  { label: "Activity", href: "/#activity", index: "03" },
  { label: "Let's talk", href: "/#contact", index: "04" },
] as const;

export function HeaderNav(): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);

  const closeMenu = useCallback(() => {
    setOpen(false);
  }, []);

  useLayoutEffect(() => {
    return () => {
      setOpen(false);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        menuButtonRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const rafId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        return;
      }

      if (event.key === "Tab") {
        const drawer = drawerRef.current;
        if (!drawer) return;

        const focusable = Array.from(
          drawer.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );

        if (focusable.length === 0) {
          event.preventDefault();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !drawer.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !drawer.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, closeMenu]);

  return (
    <>
      <header
        inert={open}
        className="sticky top-0 z-50 flex h-16 items-center border-b border-border bg-[#e4eaf3]/85 backdrop-blur-md"
      >
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-5 md:px-12">
          <Link
            href="/#top"
            className="text-[1.0625rem] font-bold tracking-tight text-[#0e1015] transition-opacity hover:opacity-80"
          >
            Wafi Annafis
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/#contact"
              data-cursor="plus"
              className="lusion-pill hidden min-h-[38px] px-4 py-2 sm:inline-flex"
            >
              <span>LET&apos;S TALK</span>
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rounded-full bg-[#1a2ffb]"
              />
            </Link>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-controls="studio-nav-drawer"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              data-cursor={open ? "close" : "plus"}
              className="lusion-pill lusion-pill--light min-h-[38px] px-4 py-2"
            >
              <span>{open ? "CLOSE" : "MENU"}</span>
              <span aria-hidden="true" className="flex items-center gap-1">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen dark Lusion studio drawer */}
      <div
        ref={drawerRef}
        id="studio-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-0 z-[70] flex flex-col justify-between bg-[#0c0e14] px-5 py-6 text-[#f2f5fa] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:px-12 md:py-8 ${
          open
            ? "pointer-events-auto visible translate-y-0 opacity-100"
            : "pointer-events-none invisible -translate-y-4 opacity-0"
        }`}
      >
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between">
          <Link
            href="/#top"
            tabIndex={open ? 0 : -1}
            onClick={closeMenu}
            className="text-[1.0625rem] font-bold tracking-tight text-[#f2f5fa]"
          >
            Wafi Annafis
          </Link>

          <button
            ref={closeButtonRef}
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={closeMenu}
            data-cursor="close"
            className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 font-mono text-xs font-medium tracking-widest text-[#f2f5fa] uppercase transition-colors hover:border-[#1a2ffb] hover:bg-[#1a2ffb]"
          >
            <span>CLOSE</span>
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <nav
          aria-label="Full screen navigation"
          className="mx-auto w-full max-w-[1280px]"
        >
          <ul className="divide-y divide-white/10 border-y border-white/10">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  tabIndex={open ? 0 : -1}
                  onClick={closeMenu}
                  data-cursor="view"
                  className="group flex items-center justify-between py-5 transition-colors hover:text-[#8fa4ff] md:py-7"
                >
                  <div className="flex items-baseline gap-4 md:gap-8">
                    <span className="font-mono text-xs text-[#a1abc0] transition-colors group-hover:text-[#1a2ffb]">
                      {item.index}
                    </span>
                    <span
                      className="font-semibold tracking-[-0.03em] transition-transform duration-300 group-hover:translate-x-2"
                      style={{ fontSize: "clamp(2rem, 5vw, 4.25rem)" }}
                    >
                      {item.label}
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="font-mono text-lg text-[#a1abc0] transition-all duration-300 group-hover:translate-x-1 group-hover:text-[#1a2ffb]"
                  >
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-4 font-mono text-xs tracking-wider text-[#a1abc0] uppercase">
          <span>Systems · Web3 · Full-Stack</span>
          <div className="flex items-center gap-6">
            <a
              href="mailto:wafiannafis767@gmail.com"
              tabIndex={open ? 0 : -1}
              className="transition-colors hover:text-[#f2f5fa]"
            >
              wafiannafis767@gmail.com
            </a>
            <a
              href="https://github.com/wafi-here"
              target="_blank"
              rel="noreferrer"
              tabIndex={open ? 0 : -1}
              className="transition-colors hover:text-[#f2f5fa]"
            >
              GitHub
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
