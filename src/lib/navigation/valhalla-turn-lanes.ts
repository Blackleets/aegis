// Bitmask directions (Valhalla spec)
export const LaneDirection = {
  NONE: 0,
  LEFT: 1,           // 0b0001
  SLIGHT_LEFT: 2,    // 0b0010
  STRAIGHT: 4,       // 0b0100
  RIGHT: 8,          // 0b1000
  SLIGHT_RIGHT: 16,  // 0b10000
  SHARP_LEFT: 32,    // 0b100000
  SHARP_RIGHT: 64,   // 0b1000000
  UTURN_LEFT: 128,   // 0b10000000
  UTURN_RIGHT: 256,  // 0b100000000
  MERGE_LEFT: 512,   // 0b1000000000
  MERGE_RIGHT: 1024, // 0b10000000000
} as const;

export interface ParsedLane {
  directions: number;      // bitmask
  active: number;          // bitmask (preferred)
  valid: number;           // bitmask (allowed)
  primaryDirection: string; // human-readable
  isPreferred: boolean;
  isAllowed: boolean;
}

export function parseTurnLanes(lanes: Array<{ directions: number; active: number; valid: number }>): ParsedLane[] {
  return lanes.map(lane => {
    const dirs = decodeDirections(lane.directions);
    const activeDirs = decodeDirections(lane.active);
    const validDirs = decodeDirections(lane.valid);
    
    return {
      directions: lane.directions,
      active: lane.active,
      valid: lane.valid,
      primaryDirection: dirs[0] || 'none',
      isPreferred: activeDirs.length > 0,
      isAllowed: validDirs.length > 0,
    };
  });
}

function decodeDirections(bitmask: number): string[] {
  const result: string[] = [];
  for (const [name, value] of Object.entries(LaneDirection)) {
    if (name !== 'NONE' && (bitmask & value) === value) {
      result.push(name.toLowerCase().replace('_', ' '));
    }
  }
  return result;
}

// Genera SVG para lane arrows
export function generateLaneSVG(lanes: ParsedLane[], currentLane?: number): string {
  const laneWidth = 28;
  const laneHeight = 40;
  const gap = 4;
  const totalWidth = lanes.length * (laneWidth + gap) - gap;
  
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${laneHeight}" viewBox="0 0 ${totalWidth} ${laneHeight}">`;
  
  lanes.forEach((lane, i) => {
    const x = i * (laneWidth + gap);
    const isCurrent = i === currentLane;
    const isPreferred = lane.isPreferred;
    
    // Lane background
    svg += `<rect x="${x}" y="0" width="${laneWidth}" height="${laneHeight}" fill="${isCurrent ? '#06b6d4' : isPreferred ? '#0891b2' : '#1e293b'}" rx="2" stroke="${isCurrent ? '#22d3ee' : '#334155'}" stroke-width="${isCurrent ? 2 : 1}"/>`;
    
    // Direction arrows
    const dirs = decodeDirections(lane.directions);
    dirs.forEach((dir, idx) => {
      const arrow = directionToArrowSVG(dir);
      const y = 8 + idx * 12;
      svg += `<g transform="translate(${x + laneWidth/2 - 8}, ${y})">${arrow}</g>`;
    });
    
    // Active indicator
    if (lane.isPreferred) {
      svg += `<circle cx="${x + laneWidth - 6}" cy="6" r="4" fill="#22d3ee"/>`;
    }
  });
  
  svg += '</svg>';
  return svg;
}

function directionToArrowSVG(dir: string): string {
  const arrows: Record<string, string> = {
    'left': 'M8 12 L2 12 M2 12 L6 8 M2 12 L6 16',
    'slight left': 'M8 12 L2 12 M2 12 L6 8 M8 12 L14 8',
    'straight': 'M12 2 L12 22 M8 8 L12 12 L16 8',
    'right': 'M16 12 L22 12 M22 12 L18 8 M22 12 L18 16',
    'slight right': 'M16 12 L22 12 M22 12 L18 16 M16 12 L10 8',
    'sharp left': 'M8 12 L2 12 M2 12 L6 8 M8 12 L14 2',
    'sharp right': 'M16 12 L22 12 M22 12 L18 16 M16 12 L10 2',
    'uturn left': 'M8 12 A8 8 0 0 1 8 12 M8 12 L4 8 M8 12 L4 16',
    'uturn right': 'M16 12 A8 8 0 0 0 16 12 M16 12 L20 8 M16 12 L20 16',
    'merge left': 'M8 12 L2 12 M8 12 L14 12 M2 12 L6 8 M2 12 L6 16',
    'merge right': 'M16 12 L22 12 M16 12 L10 12 M22 12 L18 8 M22 12 L18 16',
  };
  return `<path d="${arrows[dir] || 'M12 2 L12 22'}" stroke="white" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}