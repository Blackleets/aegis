'use client';

import { memo } from 'react';
import { Circle, Wifi, WifiOff, Activity } from 'lucide-react';

type GpsSignalStatus = 'idle' | 'acquiring' | 'live' | 'degraded' | 'denied' | 'unavailable';

interface GPSQualityIndicatorProps {
  gpsSignalStatus: GpsSignalStatus;
  gpsAccuracyMeters: number | null;
  navigationActive?: boolean;
  compact?: boolean;
  showLabel?: boolean;
}

const STATUS_CONFIG: Record<GpsSignalStatus, {
  color: string;
  bgColor: string;
  icon: typeof Activity;
  pulse: boolean;
  label: { en: string; es: string };
  accuracyThresholds: { precise: number; usable: number };
}> = {
  idle: {
    color: '#94A3B8',
    bgColor: 'rgba(148, 163, 184, 0.12)',
    icon: WifiOff,
    pulse: false,
    label: { en: 'GPS idle', es: 'GPS inactivo' },
    accuracyThresholds: { precise: 15, usable: 45 },
  },
  acquiring: {
    color: '#60A5FA',
    bgColor: 'rgba(96, 165, 250, 0.12)',
    icon: Activity,
    pulse: true,
    label: { en: 'Acquiring…', es: 'Buscando…' },
    accuracyThresholds: { precise: 15, usable: 45 },
  },
  live: {
    color: '#22D3EE',
    bgColor: 'rgba(34, 211, 238, 0.12)',
    icon: Wifi,
    pulse: true,
    label: { en: 'GPS live', es: 'GPS activo' },
    accuracyThresholds: { precise: 15, usable: 45 },
  },
  degraded: {
    color: '#FBBF24',
    bgColor: 'rgba(251, 191, 36, 0.12)',
    icon: Wifi,
    pulse: true,
    label: { en: 'Weak signal', es: 'Señal débil' },
    accuracyThresholds: { precise: 15, usable: 45 },
  },
  denied: {
    color: '#F87171',
    bgColor: 'rgba(248, 113, 113, 0.12)',
    icon: WifiOff,
    pulse: false,
    label: { en: 'No permission', es: 'Sin permiso' },
    accuracyThresholds: { precise: 15, usable: 45 },
  },
  unavailable: {
    color: '#94A3B8',
    bgColor: 'rgba(148, 163, 184, 0.12)',
    icon: WifiOff,
    pulse: false,
    label: { en: 'Unavailable', es: 'No disponible' },
    accuracyThresholds: { precise: 15, usable: 45 },
  },
};

function getAccuracyQuality(accuracyMeters: number | null, thresholds: { precise: number; usable: number }): {
  level: 'precise' | 'usable' | 'weak' | 'unknown';
  label: { en: string; es: string };
  color: string;
} {
  if (accuracyMeters === null || !Number.isFinite(accuracyMeters)) {
    return {
      level: 'unknown',
      label: { en: 'No accuracy', es: 'Sin precisión' },
      color: '#94A3B8',
    };
  }
  if (accuracyMeters <= thresholds.precise) {
    return {
      level: 'precise',
      label: { en: 'Precise', es: 'Preciso' },
      color: '#22D3EE',
    };
  }
  if (accuracyMeters <= thresholds.usable) {
    return {
      level: 'usable',
      label: { en: 'Good', es: 'Bueno' },
      color: '#34D399',
    };
  }
  return {
    level: 'weak',
    label: { en: 'Weak', es: 'Débil' },
    color: '#FBBF24',
  };
}

export default memo(function GPSQualityIndicator({
  gpsSignalStatus,
  gpsAccuracyMeters,
  navigationActive = false,
  compact = false,
  showLabel = true,
}: GPSQualityIndicatorProps) {
  const config = STATUS_CONFIG[gpsSignalStatus];
  const accuracy = getAccuracyQuality(gpsAccuracyMeters, config.accuracyThresholds);
  
  const isLive = gpsSignalStatus === 'live' || gpsSignalStatus === 'acquiring';
  const showAccuracy = navigationActive && gpsAccuracyMeters !== null && gpsSignalStatus === 'live';

  if (compact) {
    return (
      <div className="flex items-center gap-1.5" aria-label="GPS status">
        <div
          className={`relative flex h-7 w-7 items-center justify-center rounded-full transition-colors ${config.pulse ? 'animate-aegis-pulse' : ''}`}
          style={{ backgroundColor: config.bgColor }}
        >
          <config.icon className="h-3.5 w-3.5" style={{ color: config.color }} />
          {config.pulse && (
            <span
              className="absolute inset-0 rounded-full animate-ping opacity-75"
              style={{ border: `1px solid ${config.color}`, backgroundColor: 'transparent' }}
              aria-hidden="true"
            />
          )}
        </div>
        {showLabel && (
          <span className="text-[9px] font-mono uppercase tracking-[0.1em]" style={{ color: config.color }}>
            {config.label.es}
          </span>
        )}
        {showAccuracy && (
          <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-medium tabular-nums" style={{ color: accuracy.color }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accuracy.color }} />
            ±{Math.round(gpsAccuracyMeters!)}m
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2" aria-label="GPS quality">
      <div
        className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all ${config.pulse ? 'animate-aegis-pulse' : ''}`}
        style={{ backgroundColor: config.bgColor }}
      >
        <config.icon className="h-4 w-4" style={{ color: config.color }} />
        {config.pulse && (
          <span
            className="absolute inset-0 rounded-full animate-ping opacity-75"
            style={{ border: `1px solid ${config.color}`, backgroundColor: 'transparent' }}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-[10px] font-mono uppercase tracking-[0.12em] truncate" style={{ color: config.color }}>
          {config.label.es}
        </span>
        {showAccuracy && (
          <div className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accuracy.color }} />
            <span className="text-[9px] font-medium tabular-nums" style={{ color: accuracy.color }}>
              {accuracy.label.es} ±{Math.round(gpsAccuracyMeters!)}m
            </span>
          </div>
        )}
      </div>
    </div>
  );
});