"use client";

import React, { useId, useState } from "react";

export interface ScopeItem {
  title: string;
  details: string;
  defaultOpen?: boolean;
}

export interface ScopeAccordionProps {
  items: ScopeItem[];
  className?: string;
}

export function ScopeAccordion({
  items,
  className = "",
}: ScopeAccordionProps): React.JSX.Element {
  const baseId = useId();
  const [openMap, setOpenMap] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {};
    items.forEach((item, index) => {
      if (item.defaultOpen) {
        initial[index] = true;
      }
    });
    return initial;
  });

  const toggleItem = (index: number) => {
    setOpenMap((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <div className={`border-t border-border ${className}`}>
      {items.map((item, index) => {
        const isOpen = Boolean(openMap[index]);
        const buttonId = `${baseId}-btn-${index}`;
        const panelId = `${baseId}-panel-${index}`;

        return (
          <div key={item.title} className="border-b border-border">
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(index)}
                data-cursor={isOpen ? "close" : "plus"}
                className="group flex w-full items-center justify-between gap-6 py-6 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a2ffb] md:py-8"
              >
                <span className="flex items-baseline gap-4 md:gap-7">
                  <span
                    className={`font-mono text-xs tracking-widest tabular-nums transition-colors duration-300 ${
                      isOpen ? "text-[#1a2ffb]" : "text-[#5a6475]"
                    }`}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="text-lg font-medium tracking-tight text-[#0e1015] transition-colors group-hover:text-[#1a2ffb] sm:text-xl md:text-[1.75rem]">
                    {item.title}
                  </span>
                </span>

                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                    isOpen
                      ? "border-[#1a2ffb]/45 bg-[#1a2ffb]/10 text-[#1a2ffb]"
                      : "border-border bg-[#e4eaf3]/60 text-[#5a6475] group-hover:border-[#0e1015]/35 group-hover:text-[#0e1015]"
                  }`}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? "rotate-45 text-[#1a2ffb]" : "rotate-0"
                    }`}
                  >
                    <path
                      d="M12 5V19M5 12H19"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              aria-hidden={!isOpen}
              inert={!isOpen}
              className={`grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isOpen
                  ? "visible grid-rows-[1fr] opacity-100"
                  : "invisible grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="max-w-[68ch] pb-7 pl-0 text-sm leading-relaxed text-[#39404d] md:pl-11 md:text-base">
                  {item.details}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
