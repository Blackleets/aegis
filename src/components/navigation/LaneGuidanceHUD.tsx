'use client';

import { useNavigationStore } from '@/stores/navigation';
import { parseTurnLanes, generateLaneSVG } from '@/lib/navigation/valhalla-turn-lanes';

export function LaneGuidanceHUD() {
  const { activeManeuver, currentLane } = useNavigationStore();
  const lanes = activeManeuver?.lanes ? parseTurnLanes(activeManeuver.lanes) : [];

  if (lanes.length === 0) return null;

  const svg = generateLaneSVG(lanes, currentLane);

  return (
    <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-40 px-2 py-1 bg-gray-900/90 backdrop-blur rounded-lg border border-cyan-500/30 shadow-lg">
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono text-cyan-400">LANES</span>
        <div dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
    </div>
  );
}