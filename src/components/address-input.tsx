"use client";

import { MapPin } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Suggestion } from "@/lib/address";

type Props = React.ComponentProps<"input"> & {
  /** Suggest cities only, not street addresses or ZIP codes. */
  cities?: boolean;
};

/**
 * A location field that suggests US addresses, cities and ZIP codes as you type (combobox pattern).
 * The field stays uncontrolled, so forms still read it with FormData and clear it with reset(), and any typed text is kept.
 */
export function AddressInput({ cities = false, ...props }: Props) {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [answered, setAnswered] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const query = text.trim();
    if (query.length < 3) return;
    const controller = new AbortController();
    // Waits for a pause in typing. An average typist leaves ~300 ms between keys, so less than this spends a lookup on nearly every letter.
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ text: query, ...(cities && { type: "city" }) });
        const response = await fetch(`/api/address?${params}`, { signal: controller.signal });
        const data = response.ok ? await response.json() : null;
        setSuggestions(data?.suggestions ?? []);
        setAnswered(Boolean(data));
        setActive(-1);
      } catch {
        // Cancelled by newer typing, or offline: the field still takes whatever they type.
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, cities]);

  // Earlier matches stay up while newer ones load, so the list doesn't flicker.
  const shown = open && answered && text.trim().length >= 3;
  const none = suggestions.length === 0;

  function pick(suggestion: Suggestion) {
    const field = input.current;
    if (field) field.value = field.maxLength > 0 ? suggestion.value.slice(0, field.maxLength) : suggestion.value;
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && shown) {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "ArrowDown" && !shown && event.currentTarget.value === text) {
      // Only for the search the matches belong to, not a picked match or a field the form has cleared.
      setOpen(true);
    } else if (shown && !none && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const last = suggestions.length - 1;
      setActive(event.key === "ArrowDown" ? (active >= last ? 0 : active + 1) : active <= 0 ? last : active - 1);
    } else if (shown && event.key === "Enter" && active >= 0) {
      event.preventDefault();
      pick(suggestions[active]);
    }
  }

  return (
    <div className="address-box">
      <input
        {...props}
        ref={input}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={shown && !none}
        aria-controls={listId}
        aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          // A highlight from before this keystroke would let Enter pick a row they've typed past.
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      />
      {shown ? (
        // Keeps focus in the field when the list is clicked, so blur doesn't close it before the click lands.
        <div className="address-list" onMouseDown={(event) => event.preventDefault()}>
          {none ? (
            <p>No matches yet. You can keep typing; any location works.</p>
          ) : (
            <ul id={listId} role="listbox" aria-label="Suggestions">
              {suggestions.map((suggestion, index) => (
                <li
                  key={suggestion.value}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  onClick={() => pick(suggestion)}
                  onMouseEnter={() => setActive(index)}
                >
                  <MapPin size={16} aria-hidden="true" />
                  <span>
                    <strong>{suggestion.main}</strong>
                    <span>{suggestion.sub}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="address-credit">
            Powered by <a href="https://www.geoapify.com/" target="_blank" rel="noopener">Geoapify</a>
          </p>
        </div>
      ) : null}
      <span className="address-count" role="status">
        {shown ? (none ? "No matches" : `${suggestions.length} suggestions. Use the arrow keys to choose one.`) : ""}
      </span>
    </div>
  );
}
