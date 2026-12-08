'use client';

import { useState, useEffect, useRef, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, ChevronLeft, ChevronRight, X, Play, Pause } from 'lucide-react';
import type { Locale } from '@/lib/i18n';

interface TimePickerProps {
  selectedDate: Date | null;
  onDateChange: (_date: Date | null) => void;
  locale: Locale;
  minDate?: Date;
  maxDate?: Date;
  showTime?: boolean;
  availableTimes?: string[]; // ISO strings for discrete time steps (e.g., WMTS time dimension)
  isPlaying?: boolean;
  onPlayToggle?: () => void;
  playbackSpeed?: number; // steps per second
}

const timePickerCopy = {
  en: {
    selectDate: 'Select date',
    selectTime: 'Select time',
    now: 'Now',
    play: 'Play animation',
    pause: 'Pause animation',
    speed: 'Speed',
    clear: 'Clear',
    today: 'Today',
    noData: 'No data available for this time',
  },
  es: {
    selectDate: 'Seleccionar fecha',
    selectTime: 'Seleccionar hora',
    now: 'Ahora',
    play: 'Reproducir animación',
    pause: 'Pausar animación',
    speed: 'Velocidad',
    clear: 'Limpiar',
    today: 'Hoy',
    noData: 'Sin datos para esta hora',
  },
} as const;

function formatDate(date: Date, locale: Locale): string {
  return date.toLocaleDateString(locale === 'es' ? 'es-ES' : 'en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatTime(date: Date, locale: Locale): string {
  return date.toLocaleTimeString(locale === 'es' ? 'es-ES' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }) + ' UTC';
}

function formatISOTime(date: Date): string {
  // Format as YYYY-MM-DDTHH:MM:SSZ for WMTS time dimension
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function parseISOTime(iso: string): Date | null {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}

function getInitialTempDate(selectedDate: Date | null): Date | null {
  return selectedDate;
}

function getInitialTempTime(selectedDate: Date | null): string {
  return selectedDate ? formatISOTime(selectedDate).split('T')[1]?.slice(0, 5) || '00:00' : '';
}

function TimePickerInner({
  selectedDate,
  onDateChange,
  locale,
  minDate,
  maxDate,
  showTime = true,
  availableTimes,
  isPlaying = false,
  onPlayToggle,
  playbackSpeed = 1,
}: TimePickerProps) {
  const t = timePickerCopy[locale] ?? timePickerCopy.en;
  const [open, setOpen] = useState(false);
  const [tempDate, setTempDate] = useState<Date | null>(() => getInitialTempDate(selectedDate));
  const [tempTime, setTempTime] = useState<string>(() => getInitialTempTime(selectedDate));
  const [showCalendar, setShowCalendar] = useState(true);
  
  // Track previous selectedDate to detect external changes
  const prevSelectedDateRef = useRef<Date | null>(selectedDate);

  // Sync temp state with selectedDate when it changes externally
  useEffect(() => {
    const prev = prevSelectedDateRef.current;
    const curr = selectedDate;
    
    // Only update if the date actually changed (not just same reference)
    const hasChanged = (prev === null && curr !== null) || 
                       (prev !== null && curr === null) ||
                       (prev !== null && curr !== null && prev.getTime() !== curr.getTime());
    
    if (hasChanged) {
      prevSelectedDateRef.current = curr;
      setTempDate(curr);
      setTempTime(curr ? formatISOTime(curr).split('T')[1]?.slice(0, 5) || '00:00' : '');
    }
  }, [selectedDate]);

  const now = new Date();
  const min = minDate ?? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
  const max = maxDate ?? now;

  const handleApply = () => {
    if (!tempDate) {
      onDateChange(null);
      setOpen(false);
      return;
    }
    let finalDate = tempDate;
    if (showTime && tempTime) {
      const timeParts = tempTime.split(':');
      const hours = Number(timeParts[0]);
      const minutes = Number(timeParts[1]);
      finalDate = new Date(tempDate);
      finalDate.setUTCHours(hours, minutes, 0, 0);
    } else {
      finalDate = new Date(tempDate);
      finalDate.setUTCHours(0, 0, 0, 0);
    }
    // Clamp to available times if provided
    if (availableTimes && availableTimes.length > 0) {
      const parsed = availableTimes.map(parseISOTime).filter((d): d is Date => d !== null);
      if (parsed.length > 0) {
        const closest = parsed.reduce((prev, curr) =>
          Math.abs(curr.getTime() - finalDate.getTime()) < Math.abs(prev.getTime() - finalDate.getTime()) ? curr : prev
        );
        finalDate = closest;
      }
    }
    onDateChange(finalDate);
    setOpen(false);
  };

  const handleClear = () => {
    onDateChange(null);
    setTempDate(null);
    setTempTime('');
  };

  const handleNow = () => {
    const now = new Date();
    setTempDate(now);
    setTempTime(formatISOTime(now).split('T')[1]?.slice(0, 5) || '00:00');
  };

  const handlePrevStep = () => {
    if (!availableTimes || availableTimes.length === 0 || !tempDate) return;
    const parsed = availableTimes.map(parseISOTime).filter((d): d is Date => d !== null).sort((a, b) => a.getTime() - b.getTime());
    const idx = parsed.findIndex(d => d.getTime() === tempDate.getTime());
    const newIdx = idx > 0 ? idx - 1 : parsed.length - 1;
    const newDate = parsed[newIdx];
    if (!newDate) return;
    setTempDate(newDate);
    setTempTime(formatISOTime(newDate).split('T')[1]?.slice(0, 5) || '00:00');
  };

  const handleNextStep = () => {
    if (!availableTimes || availableTimes.length === 0 || !tempDate) return;
    const parsed = availableTimes.map(parseISOTime).filter((d): d is Date => d !== null).sort((a, b) => a.getTime() - b.getTime());
    const idx = parsed.findIndex(d => d.getTime() === tempDate.getTime());
    const newIdx = idx >= 0 && idx < parsed.length - 1 ? idx + 1 : 0;
    const newDate = parsed[newIdx];
    if (!newDate) return;
    setTempDate(newDate);
    setTempTime(formatISOTime(newDate).split('T')[1]?.slice(0, 5) || '00:00');
  };

  const renderCalendar = () => {
    if (!tempDate) return null;
    const year = tempDate.getUTCFullYear();
    const month = tempDate.getUTCMonth();
    const firstDay = new Date(Date.UTC(year, month, 1));
    const lastDay = new Date(Date.UTC(year, month + 1, 0));
    const startDay = firstDay.getUTCDay(); // 0 = Sunday
    const daysInMonth = lastDay.getUTCDate();
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    const weeks: (Date | null)[][] = [];
    let week: (Date | null)[] = [];
    // Empty cells before first day
    for (let i = 0; i < startDay; i++) week.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(Date.UTC(year, month, day));
      week.push(date);
      if (week.length === 7) {
        weeks.push(week);
        week = [];
      }
    }
    // Fill remaining
    while (week.length < 7 && week.length > 0) week.push(null);
    if (week.length > 0) weeks.push(week);

    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between mb-2">
          <button onClick={() => setTempDate(new Date(Date.UTC(year, month - 1, 1)))} className="p-1 rounded hover:bg-white/[0.05]" aria-label="Previous month"><ChevronLeft className="h-3.5 w-3.5" /></button>
          <span className="text-[10px] font-mono text-[var(--text-primary)]">{firstDay.toLocaleDateString(locale === 'es' ? 'es-ES' : 'en-US', { month: 'long', year: 'numeric' })}</span>
          <button onClick={() => setTempDate(new Date(Date.UTC(year, month + 1, 1)))} className="p-1 rounded hover:bg-white/[0.05]" aria-label="Next month"><ChevronRight className="h-3.5 w-3.5" /></button>
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
            <div key={i} className="text-[8px] text-[var(--text-muted)] font-mono py-0.5">{d}</div>
          ))}
          {weeks.map((w, wi) => w.map((day, di) => {
            if (!day) return <div key={`${wi}-${di}`} className="h-6" />;
            const iso = day.toISOString().split('T')[0];
            const isSelected = tempDate?.toISOString().split('T')[0] === iso;
            const isToday = iso === todayStr;
            const isDisabled = day < min || day > max;
            return (
              <button
                key={`${wi}-${di}`}
                onClick={() => !isDisabled && setTempDate(day)}
                disabled={isDisabled}
                className={`h-6 w-6 rounded text-[9px] font-mono transition-all ${
                  isSelected ? 'bg-[var(--gold-primary)] text-[var(--bg-void)] font-bold' :
                  isToday ? 'ring-1 ring-[var(--gold-primary)] text-[var(--gold-primary)]' :
                  isDisabled ? 'text-[var(--text-muted)]/30' :
                  'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.03]'
                }`}
              >
                {day.getUTCDate()}
              </button>
            );
          }))}
        </div>
      </div>
    );
  };

  const renderTimePicker = () => {
    if (!showTime) return null;
    return (
      <div className="space-y-2 pt-2 border-t border-[var(--border-secondary)]/35">
        <div className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span className="text-[9px] font-mono text-[var(--text-secondary)]">{t.selectTime}</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="time"
            value={tempTime}
            onChange={(e) => setTempTime(e.target.value)}
            className="flex-1 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded px-2 py-1 text-[10px] font-mono text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--gold-primary)]"
            step={300} // 5 minutes
          />
          {availableTimes && availableTimes.length > 0 && (
            <>
              <button onClick={handlePrevStep} className="p-1 rounded hover:bg-white/[0.05]" aria-label="Previous time step"><ChevronLeft className="h-3.5 w-3.5" /></button>
              <button onClick={handleNextStep} className="p-1 rounded hover:bg-white/[0.05]" aria-label="Next time step"><ChevronRight className="h-3.5 w-3.5" /></button>
            </>
          )}
        </div>
        {availableTimes && availableTimes.length > 0 && onPlayToggle && (
          <div className="flex items-center gap-2">
            <button onClick={onPlayToggle} className="flex items-center gap-1 px-2 py-1 rounded bg-[var(--gold-primary)]/10 border border-[var(--border-primary)] text-[8px] font-mono text-[var(--gold-primary)] hover:bg-[var(--gold-primary)]/20">
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{isPlaying ? t.pause : t.play}</span>
            </button>
            <select
              value={playbackSpeed}
              onChange={() => {}}
              className="flex-1 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded px-2 py-1 text-[9px] font-mono text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--gold-primary)]"
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={4}>4x</option>
            </select>
          </div>
        )}
      </div>
    );
  };

  const displayValue = selectedDate
    ? `${formatDate(selectedDate, locale)}${showTime ? ` ${formatTime(selectedDate, locale)}` : ''}`
    : t.selectDate;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-2 py-1.5 rounded border border-[var(--border-primary)] bg-[var(--bg-tertiary)] text-left transition-colors hover:border-[var(--border-active)]"
      >
        <Calendar className="h-3.5 w-3.5 flex-shrink-0 text-[var(--text-muted)]" />
        <span className="flex-1 text-[10px] font-mono truncate" style={{ color: selectedDate ? 'var(--text-primary)' : 'var(--text-muted)' }}>
          {displayValue}
        </span>
        {selectedDate && (
          <button onClick={handleClear} className="p-0.5 rounded hover:bg-white/[0.05]" aria-label={t.clear}><X className="h-3 w-3 text-[var(--text-muted)]" /></button>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-full left-0 right-0 mb-1 glass-panel p-2.5 w-56"
            style={{ zIndex: 100 }}
          >
            <div className="flex items-center gap-2 mb-2">
              <button onClick={handleNow} className="flex-1 px-2 py-1 text-[9px] font-mono text-[var(--text-secondary)] rounded hover:bg-white/[0.05]">{t.today}</button>
              <button onClick={handleClear} className="flex-1 px-2 py-1 text-[9px] font-mono text-[var(--text-secondary)] rounded hover:bg-white/[0.05]">{t.clear}</button>
            </div>
            <div className="border-b border-[var(--border-secondary)]/35 mb-2">
              <div className="flex gap-1 mb-2">
                <button
                  onClick={() => setShowCalendar(true)}
                  className={`flex-1 px-2 py-1 text-[9px] font-mono rounded text-[var(--text-secondary)] transition-colors ${
                    showCalendar ? 'bg-[var(--gold-primary)]/10 text-[var(--gold-primary)]' : 'hover:bg-white/[0.03]'
                  }`}>
                  <Calendar className="h-3 w-3 inline mr-1" /> {t.selectDate}
                </button>
                {showTime && (
                  <button
                    onClick={() => setShowCalendar(false)}
                    className={`flex-1 px-2 py-1 text-[9px] font-mono rounded text-[var(--text-secondary)] transition-colors ${
                      !showCalendar ? 'bg-[var(--gold-primary)]/10 text-[var(--gold-primary)]' : 'hover:bg-white/[0.03]'
                    }`}>
                    <Clock className="h-3 w-3 inline mr-1" /> {t.selectTime}
                  </button>
                )}
              </div>
            </div>
            {showCalendar ? renderCalendar() : renderTimePicker()}
            <div className="mt-2 flex gap-1.5 border-t border-[var(--border-secondary)]/35 pt-2">
              <button onClick={handleApply} className="flex-1 px-2 py-1 bg-[var(--gold-primary)]/10 border border-[var(--border-primary)] rounded text-[9px] font-mono text-[var(--gold-primary)] hover:bg-[var(--gold-primary)]/20">Apply</button>
              <button onClick={() => setOpen(false)} className="flex-1 px-2 py-1 bg-white/[0.02] border border-[var(--border-primary)] rounded text-[9px] font-mono text-[var(--text-secondary)] hover:bg-white/[0.05]">Cancel</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Wrap with memo and use selectedDate as key to reset internal state when it changes externally
export default memo(function TimePicker(props: TimePickerProps) {
  return <TimePickerInner key={props.selectedDate?.toISOString() ?? 'null'} {...props} />;
});
