import { useId, useRef, type ReactNode } from "react";

export type SegmentedTabItem = {
  id: string;
  label: string;
  icon?: ReactNode;
};

/**
 * แท็บแบบเข้าถึงได้ (WAI-ARIA tabs) ใช้ซ้ำได้ทุกหน้า
 * แสดงผลครั้งละหนึ่งมุมมองเท่านั้น เพื่อลดความยาวของหน้าและภาระในการอ่าน
 */
export function SegmentedTabs({
  items,
  activeId,
  onChange,
  label,
  className = "",
}: {
  items: SegmentedTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  label: string;
  className?: string;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const move = (dir: 1 | -1) => {
    const index = items.findIndex((i) => i.id === activeId);
    if (index < 0) return;
    const next = items[(index + dir + items.length) % items.length];
    if (!next) return;
    onChange(next.id);
    refs.current[next.id]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={`flex flex-wrap gap-2 ${className}`}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          move(1);
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      {items.map((item) => {
        const selected = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={selected}
            aria-controls={`panel-${item.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${
              selected
                ? "border-navy bg-navy text-navy-foreground"
                : "border-border bg-card text-foreground hover:border-teal"
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({
  id,
  activeId,
  children,
}: {
  id: string;
  activeId: string;
  children: ReactNode;
}) {
  const key = useId();
  if (id !== activeId) return null;
  return (
    <div key={key} role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} tabIndex={0}>
      {children}
    </div>
  );
}
