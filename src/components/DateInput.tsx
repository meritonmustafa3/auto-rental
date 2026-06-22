"use client";

import { useRef } from "react";

function openDatePicker(input: HTMLInputElement | null) {
  if (!input) return;
  input.focus();
  if (typeof input.showPicker === "function") {
    try {
      input.showPicker();
    } catch {
      /* browser may block showPicker outside a direct user gesture */
    }
  }
}

export function DateInput({
  id,
  label,
  min,
  value,
  onChange,
}: {
  id: string;
  label: string;
  min?: string;
  value: string;
  onChange: (date: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <label
        htmlFor={id}
        onClick={() => openDatePicker(inputRef.current)}
        className="mb-1.5 block cursor-pointer text-xs font-medium text-muted"
      >
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="date"
        {...(min ? { min } : {})}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => openDatePicker(e.currentTarget)}
        className="date-input w-full cursor-pointer rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
      />
    </div>
  );
}
