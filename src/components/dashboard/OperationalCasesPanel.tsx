'use client';

import { useMemo, useState } from 'react';
import { Network } from 'lucide-react';
import EntityDrawer from '@/components/dashboard/EntityDrawer';
import OperationalCaseCard from '@/components/dashboard/OperationalCaseCard';
import type { OperationalCase } from '@/lib/operational-cases';
import type { OntologyGraph } from '@/lib/ontology/types';

type CaseFilter = 'all' | 'critical' | 'high-confidence' | 'nearby';

const FILTERS: Array<{ id: CaseFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'critical', label: 'Críticos' },
  { id: 'high-confidence', label: 'Confianza alta' },
  { id: 'nearby', label: 'Cerca de mí' },
];

export default function OperationalCasesPanel({
  cases,
  currentLocation,
  onLocate,
}: {
  cases: OperationalCase[];
  currentLocation: { lat: number; lng: number } | null;
  onLocate: (_latitude: number, _longitude: number) => void;
}) {
  const [filter, setFilter] = useState<CaseFilter>('all');
  const [ontologyGraph, setOntologyGraph] = useState<OntologyGraph | null>(null);

  const visibleCases = useMemo(() => cases.filter((operationalCase) => {
    if (filter === 'critical') return operationalCase.severity === 'critical';
    if (filter === 'high-confidence') return operationalCase.confidence === 'high';
    if (filter === 'nearby') {
      if (!currentLocation) return false;
      return approximateDistanceKm(
        currentLocation.lat,
        currentLocation.lng,
        operationalCase.latitude,
        operationalCase.longitude,
      ) <= 100;
    }
    return true;
  }), [cases, currentLocation, filter]);

  return (
    <section className="mb-3 rounded-2xl border border-white/9 bg-white/[0.025] p-2.5" aria-label="Centro de casos operacionales">
      <div className="flex items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[8px] font-mono uppercase tracking-[0.2em] text-cyan-200">Centro de casos</p>
          <p className="mt-1 text-[11px] font-semibold text-white">{cases.length} situaciones corroboradas</p>
        </div>
        <span className="text-[8px] text-white/40">Solo exploración</span>
      </div>
      <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`min-h-9 shrink-0 rounded-full border px-3 text-[8px] font-semibold uppercase tracking-[0.08em] ${
              filter === item.id
                ? 'border-cyan-200/35 bg-cyan-300/15 text-cyan-100'
                : 'border-white/9 bg-black/10 text-white/55'
            }`}
            aria-pressed={filter === item.id}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-3 px-1">
        <p className="text-[7px] font-mono uppercase tracking-[0.18em] text-cyan-200/85">cluster en vivo</p>
        <p className="mt-0.5 text-[8px] text-white/40">Clusters efímeros geo+tiempo — no persistentes</p>
      </div>

      <div className="mt-2 space-y-2">
        {visibleCases.slice(0, 8).map((operationalCase) => (
          <OperationalCaseCard
            key={operationalCase.id}
            operationalCase={operationalCase}
            onLocate={onLocate}
            onInspectOntology={(selected) => {
              setOntologyGraph(operationalCaseToOntologyGraph(selected));
            }}
            onInspectLinkAnalysis={(selected) => {
              setOntologyGraph(operationalCaseToOntologyGraph(selected));
            }}
            compact
          />
        ))}
        {visibleCases.length === 0 && (
          <p className="rounded-xl border border-white/7 bg-black/10 px-3 py-4 text-center text-[9px] text-white/45">
            No hay casos que coincidan con este filtro.
          </p>
        )}
      </div>

      <div className="mt-4 border-t border-white/8 pt-3">
        <div className="flex items-end justify-between gap-2 px-1">
          <div>
            <p className="text-[7px] font-mono uppercase tracking-[0.18em] text-emerald-200/85">
              Investigaciones guardadas
            </p>
            <p className="mt-0.5 text-[8px] text-white/40">
              Funcionalidad en desarrollo
            </p>
          </div>
          <Network className="h-3.5 w-3.5 text-emerald-200/70" aria-hidden />
        </div>

        <p className="mt-2 rounded-xl border border-white/7 bg-black/10 px-3 py-3 text-center text-[9px] text-white/45">
          Aún no hay investigaciones guardadas. Próximamente: persistir clusters operacionales.
        </p>
      </div>

      {ontologyGraph && (
        <EntityDrawer graph={ontologyGraph} onClose={() => setOntologyGraph(null)} />
      )}
    </section>
  );
}

function approximateDistanceKm(latA: number, lngA: number, latB: number, lngB: number) {
  const latitudeKm = (latB - latA) * 111.32;
  const longitudeKm = (lngB - lngA) * 111.32 * Math.cos(latA * Math.PI / 180);
  return Math.hypot(latitudeKm, longitudeKm);
}

// Minimal graph builder for operational case -> ontology graph
// (replaces removed operationalCaseToOntologyGraph from ontology/investigations)
function operationalCaseToOntologyGraph(operationalCase: OperationalCase): OntologyGraph {
  const nodeId = `case-${operationalCase.id}`;
  return {
    entities: [{
      id: nodeId,
      kind: 'Event',
      label: operationalCase.title,
      latitude: operationalCase.latitude,
      longitude: operationalCase.longitude,
      confidence: operationalCase.confidence,
      attributes: { severity: operationalCase.severity, timestamp: operationalCase.openedAt },
      provenance: { source: 'operational-case', observedAt: operationalCase.openedAt },
    }],
    relationships: [],
    claims: [],
  };
}
