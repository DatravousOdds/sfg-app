import { useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover } from "radix-ui";

const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: "UTC" });
const fieldLabel = new Intl.DateTimeFormat("en-US", { month: "2-digit", day: "2-digit", year: "numeric", timeZone: "UTC" });
const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const dayOffsets: Record<string, number | undefined> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

function calendarDate(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day));
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function QuoteDatePicker({
  id,
  label,
  value,
  min = "",
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  min?: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(() => calendarDate(2000, 0, 1));
  const [monthChanged, setMonthChanged] = useState(false);
  const dayButton = useRef<HTMLButtonElement>(null);
  const focusDay = useRef(false);
  const year = active.getUTCFullYear();
  const month = active.getUTCMonth();
  const first = calendarDate(year, month, 1);
  const count = calendarDate(year, month + 1, 0).getUTCDate();
  const previousDisabled = dateKey(first) <= min;

  function moveTo(date: Date) {
    const next = min && dateKey(date) < min ? new Date(min) : date;
    if (open && (next.getUTCMonth() !== month || next.getUTCFullYear() !== year)) {
      setMonthChanged(true);
    }
    setActive(next);
  }

  function openCalendar(nextOpen: boolean) {
    if (nextOpen) {
      setMonthChanged(false);
      const now = new Date();
      moveTo(value ? new Date(value) : calendarDate(now.getFullYear(), now.getMonth(), now.getDate()));
    }
    setOpen(nextOpen);
  }

  function navigateDays(event: React.KeyboardEvent<HTMLButtonElement>) {
    const offset = dayOffsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    const next = calendarDate(year, month, active.getUTCDate() + offset);
    if (dateKey(next) < min) return;
    focusDay.current = true;
    moveTo(next);
  }

  return (
    <div className="form-field">
      <label id={`${id}-label`} htmlFor={id}>{label} (Optional)</label>
      <Popover.Root open={open} onOpenChange={openCalendar}>
        <Popover.Trigger id={id} type="button" className="quote-date-trigger" aria-labelledby={`${id}-label ${id}-value`}>
          <span id={`${id}-value`}>{value ? fieldLabel.format(new Date(value)) : "MM/DD/YYYY"}</span>
          <CalendarDays size={16} aria-hidden="true" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            className="quote-calendar"
            sideOffset={4}
            align="end"
            collisionPadding={12}
            aria-label={`${label} calendar`}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              dayButton.current?.focus();
            }}
          >
            <div className="quote-calendar-header">
              <button type="button" aria-label="Previous month" aria-disabled={previousDisabled} onClick={() => {
                if (!previousDisabled) moveTo(calendarDate(year, month - 1, 1));
              }}><ChevronLeft size={16} aria-hidden="true" /></button>
              <strong aria-live="polite">{monthLabel.format(first)}</strong>
              <button type="button" aria-label="Next month" onClick={() => moveTo(calendarDate(year, month + 1, 1))}>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="quote-calendar-days" key={dateKey(first)} data-month-changed={monthChanged || undefined}>
              {weekdays.map((day) => <span className="quote-calendar-weekday" key={day} aria-hidden="true">{day}</span>)}
              {Array.from({ length: first.getUTCDay() }, (_, offset) => <span key={`blank-${offset}`} />)}
              {Array.from({ length: count }, (_, offset) => {
                const date = calendarDate(year, month, offset + 1);
                const key = dateKey(date);
                const isActive = offset + 1 === active.getUTCDate();

                return (
                  <button
                    key={key}
                    type="button"
                    ref={isActive ? (button) => {
                      dayButton.current = button;
                      if (button && focusDay.current) {
                        focusDay.current = false;
                        button.focus();
                      }
                    } : undefined}
                    tabIndex={isActive ? 0 : -1}
                    aria-label={dayLabel.format(date)}
                    aria-pressed={key === value}
                    data-pickup={key === min || undefined}
                    disabled={key < min}
                    onKeyDown={navigateDays}
                    onClick={() => {
                      onChange(key);
                      setOpen(false);
                    }}
                  >{offset + 1}</button>
                );
              })}
            </div>
            {value && <button type="button" className="quote-calendar-clear" onClick={() => {
              onChange("");
              setOpen(false);
            }}>Clear date</button>}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
