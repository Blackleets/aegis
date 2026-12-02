import { filterClaimsWithProvenance, requireProvenance } from './provenance';
import { ontologyGraphToLinkGraph } from './link-graph';
import type {
  OntologyClaim,
  OntologyConfidence,
  OntologyEntity,
  OntologyEntityKind,
  OntologyGraph,
  OntologyRelationship,
  OntologyRelationshipType,
  Provenance,
} from './types';
import type { SavedInvestigation } from './investigations';
import type { RegionDossierLike } from './fusion-claims';

/** Supported export formats. */
export type ExportFormat = 'json' | 'markdown' | 'pdf';

/** Canonical export bundle for SavedInvestigation or Region Dossier. */
export interface DossierExportBundle {
  /** Export metadata. */
  meta: {
    exportedAt: number;
    formatVersion: 1;
    sourceType: 'investigation' | 'region-dossier';
    sourceId: string;
    title: string;
  };
  /** Full provenance chain — every claim with its source + observedAt. */
  provenance: ProvenanceEntry[];
  /** Entity graph suitable for force-graph rendering. */
  linkGraph: LinkGraphExport;
  /** Chronological timeline sorted by observedAt (oldest first). */
  timeline: TimelineEntry[];
  /** Raw ontology graph for round-trip. */
  graph: OntologyGraph;
  /** Human-readable summary. */
  summary: string;
}

/** Single provenance entry for the chain. */
export interface ProvenanceEntry {
  claimId: string;
  claimText: string;
  confidence: OntologyConfidence;
  aboutEntityIds: string[];
  source: string;
  observedAt: number;
  sourceId?: string;
  sourceRef?: string;
}

/** Force-graph export (nodes + links with stable colors/labels). */
export interface LinkGraphExport {
  nodes: LinkGraphNodeExport[];
  links: LinkGraphLinkExport[];
  legend: {
    kinds: LinkGraphLegendKind[];
    relationships: LinkGraphLegendRel[];
  };
}

export interface LinkGraphNodeExport {
  id: string;
  label: string;
  kind: OntologyEntityKind;
  confidence: OntologyConfidence;
  color: string;
  labelES: string;
}

export interface LinkGraphLinkExport {
  id: string;
  source: string;
  target: string;
  type: OntologyRelationshipType;
  confidence: OntologyConfidence;
  color: string;
  labelES: string;
}

export interface LinkGraphLegendKind {
  kind: OntologyEntityKind;
  labelES: string;
  color: string;
}

export interface LinkGraphLegendRel {
  type: OntologyRelationshipType;
  labelES: string;
  color: string;
}

/** Chronological timeline entry. */
export interface TimelineEntry {
  observedAt: number;
  iso: string;
  label: string;
  kind: 'claim' | 'entity' | 'relationship';
  entityId?: string;
  claimId?: string;
  relationshipId?: string;
  confidence: OntologyConfidence;
  provenance: Provenance;
}

/** PDF-specific options. */
export interface PdfExportOptions {
  pageSize?: 'A4' | 'Letter';
  margin?: number;
  includeGraph?: boolean;
  includeTimeline?: boolean;
  includeProvenance?: boolean;
}

/** Markdown-specific options. */
export interface MarkdownExportOptions {
  includeGraph?: boolean;
  includeTimeline?: boolean;
  includeProvenance?: boolean;
  includeRawJson?: boolean;
}

/** JSON-specific options. */
export interface JsonExportOptions {
  pretty?: boolean;
  includeRawGraph?: boolean;
}

/**
 * Build a DossierExportBundle from a SavedInvestigation.
 * Fail-closed: drops claims without valid provenance; never invents data.
 */
export function buildInvestigationExportBundle(
  investigation: SavedInvestigation,
): DossierExportBundle {
  const { graph, id, title, createdAt, updatedAt, mapPin, notes } = investigation;

  // Filter claims through provenance gate
  const validClaims = filterClaimsWithProvenance(graph.claims);

  // Build provenance chain from valid claims
  const provenance = buildProvenanceChain(validClaims);

  // Build link graph from ontology graph
  const linkGraph = buildLinkGraphExport(graph);

  // Build chronological timeline (entities + relationships + claims by observedAt)
  const timeline = buildTimeline(graph, validClaims);

  // Human-readable summary
  const summary = buildInvestigationSummary(investigation, validClaims.length, provenance.length);

  return {
    meta: {
      exportedAt: Date.now(),
      formatVersion: 1,
      sourceType: 'investigation',
      sourceId: id,
      title,
    },
    provenance,
    linkGraph,
    timeline,
    graph,
    summary,
  };
}

/**
 * Build a DossierExportBundle from a Region Dossier.
 * Fail-closed: drops sections without valid provenance.
 */
export async function buildRegionDossierExportBundle(
  dossier: RegionDossierLike,
  sourceId: string,
  title: string,
): Promise<DossierExportBundle> {
  const claims = await regionDossierToOntologyClaims(dossier);

  // Build a synthetic graph from claims (entities referenced in aboutIds)
  const graph = buildGraphFromClaims(claims);

  // Filter claims through provenance gate
  const validClaims = filterClaimsWithProvenance(claims);

  // Build provenance chain from valid claims
  const provenance = buildProvenanceChain(validClaims);

  // Build link graph
  const linkGraph = buildLinkGraphExport(graph);

  // Build chronological timeline
  const timeline = buildTimeline(graph, validClaims);

  // Human-readable summary
  const summary = buildRegionDossierSummary(dossier, validClaims.length, provenance.length);

  return {
    meta: {
      exportedAt: Date.now(),
      formatVersion: 1,
      sourceType: 'region-dossier',
      sourceId,
      title,
    },
    provenance,
    linkGraph,
    timeline,
    graph,
    summary,
  };
}

/** Build provenance chain from valid claims. */
function buildProvenanceChain(claims: OntologyClaim[]): ProvenanceEntry[] {
  return claims.map((claim) => ({
    claimId: claim.id,
    claimText: claim.text,
    confidence: claim.confidence,
    aboutEntityIds: [...claim.aboutIds],
    source: claim.provenance.source,
    observedAt: claim.provenance.observedAt,
    sourceId: claim.provenance.sourceId,
    sourceRef: claim.provenance.sourceRef,
  }));
}

/** Build link graph export with colors and Spanish labels. */
function buildLinkGraphExport(graph: OntologyGraph): LinkGraphExport {
  const { nodes, links } = ontologyGraphToLinkGraph(graph);

  const nodeExports: LinkGraphNodeExport[] = nodes.map((node) => ({
    ...node,
    color: nodeColor(node.kind),
    labelES: nodeLabelES(node.kind),
  }));

  const linkExports: LinkGraphLinkExport[] = links.map((link) => ({
    ...link,
    color: relationshipColor(link.type),
    labelES: relationshipLabelES(link.type),
  }));

  // Legend
  const kinds = Array.from(
    new Map(nodes.map((n) => [n.kind, n.kind])).values(),
  ).map((kind) => ({
    kind,
    labelES: nodeLabelES(kind),
    color: nodeColor(kind),
  }));

  const relationships = Array.from(
    new Map(links.map((l) => [l.type, l.type])).values(),
  ).map((type) => ({
    type,
    labelES: relationshipLabelES(type),
    color: relationshipColor(type),
  }));

  return { nodes: nodeExports, links: linkExports, legend: { kinds, relationships } };
}

/** Build chronological timeline sorted by observedAt (oldest first). */
function buildTimeline(
  graph: OntologyGraph,
  validClaims: OntologyClaim[],
): TimelineEntry[] {
  const entries: TimelineEntry[] = [];

  // Entities with provenance
  for (const entity of graph.entities) {
    if (entity.provenance?.observedAt) {
      entries.push({
        observedAt: entity.provenance.observedAt,
        iso: new Date(entity.provenance.observedAt).toISOString(),
        label: `Entity: ${entity.label} (${entity.kind})`,
        kind: 'entity',
        entityId: entity.id,
        confidence: entity.confidence,
        provenance: entity.provenance,
      });
    }
  }

  // Relationships with provenance
  for (const rel of graph.relationships) {
    if (rel.provenance?.observedAt) {
      entries.push({
        observedAt: rel.provenance.observedAt,
        iso: new Date(rel.provenance.observedAt).toISOString(),
        label: `Relationship: ${rel.type} (${rel.fromId} → ${rel.toId})`,
        kind: 'relationship',
        relationshipId: rel.id,
        confidence: rel.confidence,
        provenance: rel.provenance,
      });
    }
  }

  // Claims with provenance
  for (const claim of validClaims) {
    entries.push({
      observedAt: claim.provenance.observedAt,
      iso: new Date(claim.provenance.observedAt).toISOString(),
      label: `Claim: ${claim.text.slice(0, 80)}${claim.text.length > 80 ? '…' : ''}`,
      kind: 'claim',
      claimId: claim.id,
      confidence: claim.confidence,
      provenance: claim.provenance,
    });
  }

  // Sort by observedAt ascending (oldest first)
  return entries.sort((a, b) => a.observedAt - b.observedAt);
}

/** Build investigation summary. */
function buildInvestigationSummary(
  investigation: SavedInvestigation,
  claimCount: number,
  provenanceCount: number,
): string {
  const { title, createdAt, updatedAt, graph, notes, mapPin } = investigation;
  const lines = [
    `# ${title}`,
    '',
    `**Source Case:** ${investigation.sourceCaseId}`,
    `**Created:** ${new Date(createdAt).toLocaleString()}`,
    `**Updated:** ${new Date(updatedAt).toLocaleString()}`,
    `**Entities:** ${graph.entities.length}`,
    `**Relationships:** ${graph.relationships.length}`,
    `**Claims (provenanced):** ${claimCount} / ${provenanceCount}`,
    '',
  ];

  if (mapPin) {
    lines.push(`**Map Pin:** ${mapPin.latitude.toFixed(4)}, ${mapPin.longitude.toFixed(4)}`);
    lines.push('');
  }

  if (notes) {
    lines.push(`**Notes:** ${notes}`);
    lines.push('');
  }

  // Entity kinds breakdown
  const kinds = new Map<OntologyEntityKind, number>();
  for (const entity of graph.entities) {
    kinds.set(entity.kind, (kinds.get(entity.kind) ?? 0) + 1);
  }
  if (kinds.size > 0) {
    lines.push('**Entity Kinds:**');
    for (const [kind, count] of kinds) {
      lines.push(`- ${kind}: ${count}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

/** Build region dossier summary. */
function buildRegionDossierSummary(
  dossier: RegionDossierLike,
  claimCount: number,
  provenanceCount: number,
): string {
  const lines = [
    `# ${dossier.location?.display_name ?? 'Region Dossier'}`,
    '',
    `**Country:** ${dossier.country?.name ?? 'Unknown'}`,
    `**Head of State:** ${dossier.head_of_state?.name ?? 'Unknown'}`,
    `**Claims (provenanced):** ${claimCount} / ${provenanceCount}`,
    '',
  ];

  if (dossier.wikipedia?.extract) {
    lines.push(`**Wikipedia:** ${dossier.wikipedia.extract.slice(0, 200)}…`);
    lines.push('');
  }

  if (dossier.live_context?.weather?.summary) {
    lines.push(`**Weather:** ${dossier.live_context.weather.summary}`);
    lines.push('');
  }

  return lines.join('\n');
}

/** Convert region dossier to ontology claims. */
async function regionDossierToOntologyClaims(dossier: RegionDossierLike): Promise<OntologyClaim[]> {
  // Reuse the fusion-claims logic via dynamic import to avoid require()
  const { regionDossierToClaims } = await import('./fusion-claims');
  return regionDossierToClaims(dossier);
}

/** Build a minimal graph from claims (entities referenced in aboutIds). */
function buildGraphFromClaims(claims: OntologyClaim[]): OntologyGraph {
  const entities: OntologyEntity[] = [];
  const relationships: OntologyRelationship[] = [];
  const entityMap = new Map<string, OntologyEntity>();

  // Collect unique entity IDs from claims
  const entityIds = new Set<string>();
  for (const claim of claims) {
    for (const id of claim.aboutIds) {
      entityIds.add(id);
    }
  }

  // Create minimal entities for referenced IDs
  for (const id of entityIds) {
    // Infer kind from ID prefix
    let kind: OntologyEntityKind = 'Evidence';
    if (id.startsWith('entity:case:')) kind = 'Case';
    else if (id.startsWith('entity:location:')) kind = 'Location';
    else if (id.startsWith('entity:signal:')) kind = 'Event';
    else if (id.startsWith('entity:region:')) kind = 'Location';

    const entity: OntologyEntity = {
      id,
      kind,
      label: id,
      provenance: { source: 'inferred', observedAt: Date.now() },
      confidence: 'low',
    };
    entityMap.set(id, entity);
    entities.push(entity);
  }

  return { entities, relationships, claims };
}

/** Node color by kind (matches link-graph.ts palette). */
function nodeColor(kind: OntologyEntityKind): string {
  const colors: Record<OntologyEntityKind, string> = {
    Case: '#22d3ee',
    Location: '#a78bfa',
    Event: '#fb7185',
    Asset: '#34d399',
    Indicator: '#fbbf24',
    Evidence: '#94a3b8',
    Person: '#60a5fa',
    Org: '#c084fc',
  };
  return colors[kind] ?? '#94a3b8';
}

/** Relationship color by type (matches link-graph.ts palette). */
function relationshipColor(type: OntologyRelationshipType): string {
  const colors: Record<OntologyRelationshipType, string> = {
    located_at: 'rgba(167,139,250,0.75)',
    observed_in: 'rgba(96,165,250,0.7)',
    corroborates: 'rgba(52,211,153,0.8)',
    derived_from: 'rgba(251,191,36,0.75)',
    related_to: 'rgba(148,163,184,0.65)',
    contains: 'rgba(34,211,238,0.75)',
  };
  return colors[type] ?? 'rgba(167,139,250,0.45)';
}

/** Spanish label for entity kind. */
function nodeLabelES(kind: OntologyEntityKind): string {
  const labels: Record<OntologyEntityKind, string> = {
    Person: 'Persona',
    Org: 'Org',
    Asset: 'Activo',
    Location: 'Lugar',
    Event: 'Evento',
    Indicator: 'Indicador',
    Evidence: 'Evidencia',
    Case: 'Caso',
  };
  return labels[kind] ?? kind;
}

/** Spanish label for relationship type. */
function relationshipLabelES(type: OntologyRelationshipType): string {
  const labels: Record<OntologyRelationshipType, string> = {
    located_at: 'ubicado en',
    observed_in: 'observado en',
    corroborates: 'corrobora',
    derived_from: 'derivado de',
    related_to: 'relacionado',
    contains: 'contiene',
  };
  return labels[type] ?? type;
}

/**
 * Export bundle to JSON string.
 */
export function exportToJson(
  bundle: DossierExportBundle,
  options: JsonExportOptions = {},
): string {
  const { pretty = true, includeRawGraph = true } = options;
  const output: typeof bundle = { ...bundle };
  if (!includeRawGraph) {
    output.graph = { entities: [], relationships: [], claims: [] };
  }
  return JSON.stringify(output, null, pretty ? 2 : 0);
}

/**
 * Export bundle to Markdown string.
 */
export function exportToMarkdown(
  bundle: DossierExportBundle,
  options: MarkdownExportOptions = {},
): string {
  const {
    includeGraph = true,
    includeTimeline = true,
    includeProvenance = true,
    includeRawJson = false,
  } = options;

  const lines: string[] = [];

  // Header
  lines.push(`# ${bundle.meta.title}`);
  lines.push('');
  lines.push(`**Export Date:** ${new Date(bundle.meta.exportedAt).toLocaleString()}`);
  lines.push(`**Source Type:** ${bundle.meta.sourceType}`);
  lines.push(`**Source ID:** ${bundle.meta.sourceId}`);
  lines.push(`**Format Version:** ${bundle.meta.formatVersion}`);
  lines.push('');

  // Summary
  lines.push('## Summary');
  lines.push('');
  lines.push(bundle.summary);
  lines.push('');

  // Provenance Chain
  if (includeProvenance && bundle.provenance.length > 0) {
    lines.push('## Provenance Chain');
    lines.push('');
    lines.push('| Claim | Source | Observed At | Confidence | Entities |');
    lines.push('|-------|--------|-------------|------------|----------|');
    for (const entry of bundle.provenance) {
      const observed = new Date(entry.observedAt).toLocaleString();
      const entities = entry.aboutEntityIds.join(', ') || '—';
      const text = entry.claimText.replace(/\|/g, '\\|').slice(0, 60);
      lines.push(
        `| ${text} | ${entry.source} | ${observed} | ${entry.confidence} | ${entities} |`,
      );
    }
    lines.push('');
  }

  // Entity Graph
  if (includeGraph && bundle.linkGraph.nodes.length > 0) {
    lines.push('## Entity Graph');
    lines.push('');
    lines.push('### Nodes');
    lines.push('');
    lines.push('| ID | Label | Kind | Confidence |');
    lines.push('|----|-------|------|------------|');
    for (const node of bundle.linkGraph.nodes) {
      lines.push(`| ${node.id} | ${node.label} | ${node.kind} | ${node.confidence} |`);
    }
    lines.push('');

    lines.push('### Links');
    lines.push('');
    lines.push('| ID | Source | Target | Type | Confidence |');
    lines.push('|----|--------|--------|------|------------|');
    for (const link of bundle.linkGraph.links) {
      lines.push(`| ${link.id} | ${link.source} | ${link.target} | ${link.type} | ${link.confidence} |`);
    }
    lines.push('');

    lines.push('### Legend');
    lines.push('');
    lines.push('**Node Kinds:**');
    for (const kind of bundle.linkGraph.legend.kinds) {
      lines.push(`- ${kind.labelES} (${kind.kind}): \`${kind.color}\``);
    }
    lines.push('');
    lines.push('**Relationship Types:**');
    for (const rel of bundle.linkGraph.legend.relationships) {
      lines.push(`- ${rel.labelES} (${rel.type}): \`${rel.color}\``);
    }
    lines.push('');
  }

  // Timeline
  if (includeTimeline && bundle.timeline.length > 0) {
    lines.push('## Chronological Timeline');
    lines.push('');
    lines.push('| Date | Type | Label | Confidence | Source |');
    lines.push('|------|------|-------|------------|--------|');
    for (const entry of bundle.timeline) {
      const date = new Date(entry.observedAt).toLocaleString();
      const source = entry.provenance.source;
      lines.push(`| ${date} | ${entry.kind} | ${entry.label} | ${entry.confidence} | ${source} |`);
    }
    lines.push('');
  }

  // Raw JSON (optional)
  if (includeRawJson) {
    lines.push('## Raw JSON');
    lines.push('');
    lines.push('```json');
    lines.push(JSON.stringify(bundle.graph, null, 2));
    lines.push('```');
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Export bundle to PDF (requires a PDF library like @react-pdf/renderer or pdfkit in Node).
 * This is a browser-compatible stub that returns a Blob.
 * For actual PDF generation, use the React component or Node script.
 */
export async function exportToPdf(
  bundle: DossierExportBundle,
  _options: PdfExportOptions = {},
): Promise<Blob> {
  // Browser: use @react-pdf/renderer or similar
  // Node: use pdfkit
  // This is a placeholder that returns the markdown as a text blob
  // Replace with actual PDF generation in production
  const markdown = exportToMarkdown(bundle, {
    includeGraph: true,
    includeTimeline: true,
    includeProvenance: true,
  });
  return new Blob([markdown], { type: 'application/pdf' });
}

/**
 * Download a blob with the given filename.
 * Browser-only utility.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  if (typeof window === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Share a blob via Web Share API (mobile).
 * Falls back to download if sharing unavailable.
 */
export async function shareBlob(blob: Blob, filename: string, title: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.share) return false;
  try {
    const file = new File([blob], filename, { type: blob.type });
    await navigator.share({ title, files: [file] });
    return true;
  } catch {
    return false;
  }
}

/**
 * Generate export filename from bundle metadata.
 */
export function generateExportFilename(bundle: DossierExportBundle, format: ExportFormat): string {
  const safeTitle = bundle.meta.title.replace(/[^a-z0-9_-]/gi, '_').slice(0, 50);
  const date = new Date(bundle.meta.exportedAt).toISOString().slice(0, 10);
  return `${bundle.meta.sourceType}-${safeTitle}-${date}.${format}`;
}