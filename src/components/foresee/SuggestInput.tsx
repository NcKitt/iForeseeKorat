import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";

type Props = {
  id: string;
  value: string;
  onChange: (v: string) => void;
  suggestions: string[];
  placeholder?: string;
  ariaLabel?: string;
  /** max suggestions shown (default 8) */
  limit?: number;
};

/**
 * ช่องค้นหาพร้อม type-ahead: โฟกัสแล้วเห็นตัวเลือกที่ค้นได้, พิมพ์แล้วตัดตัวเลือกให้แคบลง,
 * เลือกด้วยเมาส์หรือลูกศร↑↓ + Enter. ไม่พึ่ง dependency ภายนอก.
 */
export function SuggestInput({ id, value, onChange, suggestions, placeholder, ariaLabel, limit = 8 }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    const pool = suggestions.filter((s, i, a) => s && a.indexOf(s) === i);
    const list = q ? pool.filter((s) => s.toLowerCase().includes(q)) : pool;
    return list.slice(0, limit);
  }, [value, suggestions, limit]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function choose(s: string) {
    onChange(s);
    setOpen(false);
    setActive(-1);
  }

  return (
    <div ref={wrapRef} className="relative">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        id={id}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={`${id}-listbox`}
        aria-label={ariaLabel}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(a + 1, matches.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && active >= 0 && matches[active]) {
            e.preventDefault();
            choose(matches[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className="min-h-11 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm text-foreground focus-visible:border-teal focus-visible:outline-none"
      />
      {open && matches.length > 0 && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-md border border-border bg-card py-1 shadow-lg"
        >
          {matches.map((s, i) => (
            <li
              key={s}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(s);
              }}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-3 py-2 text-sm ${
                i === active ? "bg-teal text-teal-foreground" : "text-foreground hover:bg-muted"
              }`}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
