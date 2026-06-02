import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { FiCalendar, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { FieldErrorTip } from "./FieldErrorTip";

type DateFieldProps = {
  className?: string;
  disabled?: boolean;
  error?: string;
  id: string;
  label: string;
  name?: string;
  onBlur?: () => void;
  onChange?: (value: string) => void;
  placeholder?: string;
  value?: string;
};

const weekDays = ["L", "M", "M", "J", "V", "S", "D"];

/**
 * DateField muestra un selector de fecha custom.
 * Al tocar el control abre un calendario propio y devuelve valores YYYY-MM-DD.
 */
export const DateField = forwardRef<HTMLButtonElement, DateFieldProps>(
  (
    {
      className = "",
      disabled = false,
      error,
      id,
      label,
      name,
      onBlur,
      onChange,
      placeholder = "Seleccionar fecha",
      value = "",
    },
    ref,
  ) => {
    const errorId = `${id}-error`;
    const rootRef = useRef<HTMLDivElement>(null);
    const selectedDate = parseDateValue(value);
    const [isOpen, setIsOpen] = useState(false);
    const [visibleMonth, setVisibleMonth] = useState(
      () => selectedDate ?? new Date(),
    );
    const calendarDays = useMemo(
      () => getCalendarDays(visibleMonth),
      [visibleMonth],
    );

    useEffect(() => {
      if (selectedDate && !isOpen) {
        setVisibleMonth(selectedDate);
      }
    }, [isOpen, selectedDate]);

    useEffect(() => {
      const handlePointerDown = (event: MouseEvent) => {
        if (!rootRef.current?.contains(event.target as Node)) {
          setIsOpen(false);
        }
      };

      document.addEventListener("mousedown", handlePointerDown);

      return () => {
        document.removeEventListener("mousedown", handlePointerDown);
      };
    }, []);

    const handleSelectDate = (date: Date) => {
      onChange?.(formatDateValue(date));
      onBlur?.();
      setIsOpen(false);
    };

    const handleClearDate = () => {
      onChange?.("");
      onBlur?.();
      setIsOpen(false);
    };

    return (
      <div ref={rootRef}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label
            className="block text-sm font-medium text-[var(--text)]"
            htmlFor={id}
          >
            {label}
          </label>
          {error ? <FieldErrorTip id={errorId} message={error} /> : null}
        </div>

        <div className="relative">
          <button
            aria-describedby={error ? errorId : undefined}
            aria-expanded={isOpen}
            aria-haspopup="dialog"
            aria-invalid={error ? "true" : "false"}
            className={`flex h-11 w-full items-center justify-between gap-3 rounded-sm border bg-[var(--bg)] px-3 text-left text-sm text-[var(--text)] outline-none transition focus:ring-2 ${
              error
                ? "border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[var(--danger)]/20"
                : "border-[var(--border)] focus:border-[var(--accent)] focus:ring-[var(--accent)]/20"
            } disabled:pointer-events-none disabled:opacity-50 ${className}`}
            disabled={disabled}
            id={id}
            name={name}
            onBlur={onBlur}
            onClick={() => setIsOpen((currentValue) => !currentValue)}
            ref={ref}
            type="button"
          >
            <span
              className={
                selectedDate ? "text-[var(--text)]" : "text-[var(--text-muted)]"
              }
            >
              {selectedDate ? formatDisplayDate(selectedDate) : placeholder}
            </span>
            <FiCalendar
              aria-hidden="true"
              className="size-4 shrink-0 text-[var(--text-muted)]"
            />
          </button>

          {isOpen ? (
            <div className="absolute left-0 top-12 z-20 w-full min-w-0 rounded-sm border border-[var(--border)] bg-[var(--bg)] p-3 shadow-sm sm:min-w-72">
              <div className="flex items-center justify-between gap-2">
                <button
                  aria-label="Mes anterior"
                  className="inline-flex size-8 items-center justify-center rounded-sm border border-[var(--border)] text-[var(--text)] transition hover:bg-[var(--bg-muted)]"
                  onClick={() => setVisibleMonth(addMonths(visibleMonth, -1))}
                  type="button"
                >
                  <FiChevronLeft aria-hidden="true" className="size-4" />
                </button>
                <p className="text-sm font-semibold capitalize text-[var(--text)]">
                  {formatVisibleMonth(visibleMonth)}
                </p>
                <button
                  aria-label="Mes siguiente"
                  className="inline-flex size-8 items-center justify-center rounded-sm border border-[var(--border)] text-[var(--text)] transition hover:bg-[var(--bg-muted)]"
                  onClick={() => setVisibleMonth(addMonths(visibleMonth, 1))}
                  type="button"
                >
                  <FiChevronRight aria-hidden="true" className="size-4" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-7 gap-1">
                {weekDays.map((dayName, index) => (
                  <span
                    className="py-1 text-center text-xs font-semibold text-[var(--text-muted)]"
                    key={`${dayName}-${index}`}
                  >
                    {dayName}
                  </span>
                ))}

                {calendarDays.map((date) => {
                  const isSelected = selectedDate
                    ? isSameDay(date, selectedDate)
                    : false;
                  const isOutsideMonth = !isSameMonth(date, visibleMonth);

                  return (
                    <button
                      className={`h-9 rounded-sm text-sm font-medium transition ${
                        isSelected
                          ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                          : "text-[var(--text)] hover:bg-[var(--bg-muted)]"
                      } ${isOutsideMonth ? "opacity-40" : ""}`}
                      key={formatDateValue(date)}
                      onClick={() => handleSelectDate(date)}
                      type="button"
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex justify-between border-t border-[var(--border)] pt-3">
                <button
                  className="text-sm font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
                  onClick={handleClearDate}
                  type="button"
                >
                  Limpiar
                </button>
                <button
                  className="text-sm font-medium text-[var(--text)] transition hover:text-[var(--accent-2)]"
                  onClick={() => handleSelectDate(new Date())}
                  type="button"
                >
                  Hoy
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  },
);

DateField.displayName = "DateField";

function getCalendarDays(visibleMonth: Date): Date[] {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const startDate = new Date(year, month, 1 - mondayOffset);

  return Array.from(
    { length: 42 },
    (_, index) =>
      new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate() + index,
      ),
  );
}

function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function parseDateValue(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDateValue(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatDisplayDate(date: Date): string {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatVisibleMonth(date: Date): string {
  return new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function isSameDay(date: Date, comparisonDate: Date): boolean {
  return formatDateValue(date) === formatDateValue(comparisonDate);
}

function isSameMonth(date: Date, comparisonDate: Date): boolean {
  return (
    date.getFullYear() === comparisonDate.getFullYear() &&
    date.getMonth() === comparisonDate.getMonth()
  );
}
