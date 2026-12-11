import { Wind, Waves, Users, Coins, MapPin, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { CITY_ZONES } from '../data/cityData';
import type {
  CandidateEvaluation,
  CandidateSelection,
  CityZone,
  MapLayer,
} from '../types/inquiry';

interface CityMapStageProps {
  activeLayer: MapLayer;
  onChangeLayer: (layer: MapLayer) => void;
  inspectedZoneId: string;
  onInspectZone: (zoneId: string) => void;
  candidates: CandidateSelection[];
  onToggleCandidate?: (zoneId: string) => void;
  evaluations?: CandidateEvaluation[];
  finalZoneId?: string;
  selectionEnabled?: boolean;
}

function getZoneFill(zone: CityZone, layer: MapLayer, isCandidate: boolean, isFinal: boolean): string {
  if (isFinal) return '#DBEAFE';
  if (isCandidate) return '#EFF6FF';

  if (layer === 'population_transit') {
    if (zone.populationDensity >= 75) return '#FEE2E2';
    if (zone.populationDensity >= 50) return '#FFEDD5';
    return '#F1F5F9';
  }
  if (layer === 'land_cost') {
    if (zone.landCost >= 80) return '#FEF3C7';
    if (zone.landCost >= 50) return '#E0F2FE';
    return '#DCFCE7';
  }
  if (layer === 'wind_water') {
    if (zone.waterPosition.includes('상류')) return '#DCFCE7';
    if (zone.windPosition.includes('상류')) return '#F1F5F9';
    return '#F8FAFC';
  }
  return zone.accentTint;
}

export function CityMapStage({
  activeLayer,
  onChangeLayer,
  inspectedZoneId,
  onInspectZone,
  candidates,
  onToggleCandidate,
  evaluations = [],
  finalZoneId,
  selectionEnabled = false,
}: CityMapStageProps) {
  const inspectedZone = CITY_ZONES.find((z) => z.id === inspectedZoneId) || CITY_ZONES[0];

  const layers: { id: MapLayer; label: string }[] = [
    { id: 'base', label: '기본 도시 구조' },
    { id: 'wind_water', label: '바람길 · 하천' },
    { id: 'population_transit', label: '인구 · 교통망' },
    { id: 'land_cost', label: '지가 · 부지비용' },
  ];

  const getCandidateOrder = (zoneId: string) => {
    const idx = candidates.findIndex((c) => c.zoneId === zoneId);
    return idx >= 0 ? idx + 1 : null;
  };

  const getEvaluation = (zoneId: string) => evaluations.find((e) => e.zoneId === zoneId);

  return (
    <section
      aria-label="새빛시 가상 도시 지도"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
    >
      {/* Map Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            가상 도시 새빛시 입지 분석 지도
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {selectionEnabled
              ? '지도의 구역을 클릭해 세부 데이터를 확인하고 후보지를 최대 3곳까지 추가하세요.'
              : '구역을 클릭하면 인구·지가·바람길·수질 조건을 자세히 확인할 수 있습니다.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
          {layers.map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => onChangeLayer(layer.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeLayer === layer.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {layer.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive SVG City Map */}
      <div className="relative bg-[#F8FAFC] p-3 sm:p-4">
        <svg
          viewBox="0 0 800 540"
          className="w-full h-auto rounded-lg border border-slate-200 bg-[#F4F7FA] select-none"
          role="img"
          aria-label="새빛시 8개 구역 도시 계획 지도"
        >
          <defs>
            <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" strokeWidth="0.75" />
            </pattern>
            <marker
              id="windArrow"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#0284C7" />
            </marker>
            <marker
              id="riverArrow"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#0EA5E9" />
            </marker>
          </defs>

          {/* Subtle blueprint grid */}
          <rect width="800" height="540" fill="url(#gridPattern)" />

          {/* Clear River (맑은강): Flows from NE (Zone D) through center (B/E) to SW (Zone G) */}
          <path
            d="M 760,34 C 660,72 560,115 495,180 C 430,245 360,295 250,328 C 160,355 95,435 30,515"
            fill="none"
            stroke="#BAE6FD"
            strokeWidth={activeLayer === 'wind_water' ? 24 : 18}
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M 760,34 C 660,72 560,115 495,180 C 430,245 360,295 250,328 C 160,355 95,435 30,515"
            fill="none"
            stroke="#0284C7"
            strokeWidth="2"
            strokeDasharray="8 6"
            opacity={activeLayer === 'wind_water' ? 0.9 : 0.4}
          />

          {/* Major Arterial Roads & Transit Lines */}
          <g opacity={activeLayer === 'population_transit' ? 1 : 0.55}>
            {/* Horizontal East-West Spine */}
            <line x1="36" y1="204" x2="764" y2="204" stroke="#94A3B8" strokeWidth="6" />
            <line x1="36" y1="204" x2="764" y2="204" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="8 6" />
            {/* Vertical North-South Spine */}
            <line x1="254" y1="40" x2="254" y2="500" stroke="#94A3B8" strokeWidth="6" />
            <line x1="494" y1="40" x2="494" y2="500" stroke="#94A3B8" strokeWidth="6" />
            {/* Metro Line (새빛선) */}
            <path
              d="M 148,140 L 374,235 L 626,255 L 626,390"
              fill="none"
              stroke={activeLayer === 'population_transit' ? '#1D4ED8' : '#64748B'}
              strokeWidth={activeLayer === 'population_transit' ? 4 : 2}
              strokeDasharray="4 4"
            />
          </g>

          {/* 8 Interactive Urban Zones */}
          {CITY_ZONES.map((zone) => {
            const isInspected = zone.id === inspectedZone.id;
            const candidateOrder = getCandidateOrder(zone.id);
            const isCandidate = candidateOrder !== null;
            const isFinal = finalZoneId === zone.id;
            const evalData = getEvaluation(zone.id);
            const fillColor = getZoneFill(zone, activeLayer, isCandidate, isFinal);

            return (
              <g
                key={zone.id}
                onClick={() => onInspectZone(zone.id)}
                className="cursor-pointer transition-opacity"
                role="button"
                tabIndex={0}
                aria-label={`${zone.code}구역 ${zone.name} 선택`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onInspectZone(zone.id);
                  }
                }}
              >
                <polygon
                  points={zone.svgPolygon}
                  fill={fillColor}
                  fillOpacity={0.86}
                  stroke={isFinal ? '#1D4ED8' : isInspected ? '#0F172A' : isCandidate ? '#2563EB' : '#CBD5E1'}
                  strokeWidth={isFinal ? 3.5 : isInspected ? 2.5 : isCandidate ? 2.2 : 1.2}
                />

                {/* Zone Code & Title */}
                <text
                  x={zone.labelX}
                  y={zone.labelY - 12}
                  textAnchor="middle"
                  className="fill-slate-900 font-bold"
                  style={{ fontSize: '14px', fontFamily: 'var(--font-display)' }}
                >
                  {zone.code}. {zone.name}
                </text>
                <text
                  x={zone.labelX}
                  y={zone.labelY + 7}
                  textAnchor="middle"
                  className="fill-slate-600 font-medium"
                  style={{ fontSize: '11px' }}
                >
                  {zone.districtType}
                </text>

                {/* Dynamic Layer Data Badge inside Map */}
                {activeLayer === 'population_transit' && (
                  <text
                    x={zone.labelX}
                    y={zone.labelY + 26}
                    textAnchor="middle"
                    className="fill-slate-800 font-semibold"
                    style={{ fontSize: '11px', fontFamily: 'var(--font-mono)' }}
                  >
                    인구 {zone.populationDensity} · 교통 {zone.transitAccess}
                  </text>
                )}

                {activeLayer === 'land_cost' && (
                  <text
                    x={zone.labelX}
                    y={zone.labelY + 26}
                    textAnchor="middle"
                    className="fill-slate-800 font-semibold"
                    style={{ fontSize: '11px', fontFamily: 'var(--font-mono)' }}
                  >
                    지가 지수 {zone.landCost}/100
                  </text>
                )}

                {activeLayer === 'wind_water' && (
                  <text
                    x={zone.labelX}
                    y={zone.labelY + 26}
                    textAnchor="middle"
                    className="fill-sky-900 font-medium"
                    style={{ fontSize: '10.5px' }}
                  >
                    {zone.windPosition}
                  </text>
                )}

                {activeLayer === 'base' && !evalData && (
                  <text
                    x={zone.labelX}
                    y={zone.labelY + 26}
                    textAnchor="middle"
                    className="fill-slate-500"
                    style={{ fontSize: '10.5px' }}
                  >
                    {zone.features[0]}
                  </text>
                )}

                {/* Candidate Number Tag */}
                {isCandidate && !isFinal && (
                  <g transform={`translate(${zone.labelX - 38}, ${zone.labelY - 46})`}>
                    <rect width="76" height="20" rx="4" fill="#1D4ED8" />
                    <text
                      x="38"
                      y="14"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      style={{ fontSize: '11px', fontWeight: 600 }}
                    >
                      후보 {candidateOrder}순위
                    </text>
                  </g>
                )}

                {/* Final Chosen Marker */}
                {isFinal && (
                  <g transform={`translate(${zone.labelX - 42}, ${zone.labelY - 48})`}>
                    <rect width="84" height="22" rx="4" fill="#0F172A" />
                    <text
                      x="42"
                      y="15"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      style={{ fontSize: '11px', fontWeight: 700 }}
                    >
                      최종 선정 입지
                    </text>
                  </g>
                )}

                {/* Evaluated Numeric Score Stamp on Map */}
                {evalData && (
                  <g transform={`translate(${zone.labelX - 44}, ${zone.labelY + 18})`}>
                    <rect
                      width="88"
                      height="22"
                      rx="4"
                      fill={
                        evalData.verdict === '적합'
                          ? '#059669'
                          : evalData.verdict === '조건부 적합'
                          ? '#D97706'
                          : '#DC2626'
                      }
                    />
                    <text
                      x="44"
                      y="15"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      style={{ fontSize: '11px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}
                    >
                      {evalData.totalScore}점 · {evalData.verdict === '조건부 적합' ? '조건부' : evalData.verdict}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* NW Wind Vectors Overlay (shown subtly in base, prominently in wind_water) */}
          <g opacity={activeLayer === 'wind_water' ? 0.95 : 0.35} pointerEvents="none">
            <line
              x1="36"
              y1="36"
              x2="128"
              y2="112"
              stroke="#0284C7"
              strokeWidth="2.5"
              markerEnd="url(#windArrow)"
            />
            <line
              x1="280"
              y1="60"
              x2="380"
              y2="140"
              stroke="#0284C7"
              strokeWidth="2.5"
              markerEnd="url(#windArrow)"
            />
            <line
              x1="460"
              y1="305"
              x2="560"
              y2="385"
              stroke="#0284C7"
              strokeWidth="2.5"
              markerEnd="url(#windArrow)"
            />
            <rect x="28" y="14" width="122" height="22" rx="4" fill="#E0F2FE" stroke="#7DD3FC" />
            <text
              x="89"
              y="29"
              textAnchor="middle"
              fill="#0369A1"
              style={{ fontSize: '11px', fontWeight: 600 }}
            >
              주풍: 북서풍 ↘
            </text>
          </g>

          {/* River Upstream / Downstream Markers */}
          <g pointerEvents="none">
            <rect x="646" y="14" width="126" height="22" rx="4" fill="#F0FDF4" stroke="#86EFAC" />
            <text
              x="709"
              y="29"
              textAnchor="middle"
              fill="#15803D"
              style={{ fontSize: '11px', fontWeight: 600 }}
            >
              맑은강 상류(취수원)
            </text>
            <rect x="28" y="504" width="112" height="22" rx="4" fill="#E0F2FE" stroke="#7DD3FC" />
            <text
              x="84"
              y="519"
              textAnchor="middle"
              fill="#0369A1"
              style={{ fontSize: '11px', fontWeight: 600 }}
            >
              맑은강 하류 ↙
            </text>
          </g>
        </svg>
      </div>

      {/* Selected Zone Data Inspector Footer */}
      <div className="px-4 py-3.5 border-t border-slate-200 bg-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-900 text-sm">
                {inspectedZone.code}구역 · {inspectedZone.name}
              </span>
              <span aria-hidden="true">/</span>
              <span>{inspectedZone.districtType}</span>
              <span aria-hidden="true">·</span>
              <span>{inspectedZone.windPosition}</span>
              <span aria-hidden="true">·</span>
              <span>{inspectedZone.waterPosition}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              {inspectedZone.summary}
            </p>
          </div>

          {selectionEnabled && onToggleCandidate && (
            <button
              type="button"
              onClick={() => onToggleCandidate(inspectedZone.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                getCandidateOrder(inspectedZone.id)
                  ? 'bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200'
                  : 'bg-sky-700 text-white hover:bg-sky-800'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {getCandidateOrder(inspectedZone.id)
                ? `후보 ${getCandidateOrder(inspectedZone.id)}순위 해제`
                : '이 구역 후보지에 추가'}
            </button>
          )}
        </div>

        {/* Tabular Quantitative Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-3 pt-3 border-t border-slate-100">
          <div className="bg-slate-50 rounded-lg px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              <span>인구 밀도</span>
            </div>
            <div className="font-mono-num text-sm font-semibold text-slate-900 mt-0.5">
              {inspectedZone.populationDensity}
              <span className="text-xs font-normal text-slate-400"> / 100</span>
            </div>
          </div>
          <div className="bg-slate-50 rounded-lg px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Coins className="w-3.5 h-3.5 text-slate-400" />
              <span>지가(비용 부담)</span>
            </div>
            <div className="font-mono-num text-sm font-semibold text-slate-900 mt-0.5">
              {inspectedZone.landCost}
              <span className="text-xs font-normal text-slate-400"> / 100</span>
            </div>
          </div>
          <div className="bg-slate-50 rounded-lg px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>교통 접근성</span>
            </div>
            <div className="font-mono-num text-sm font-semibold text-slate-900 mt-0.5">
              {inspectedZone.transitAccess}
              <span className="text-xs font-normal text-slate-400"> / 100</span>
            </div>
          </div>
          <div className="bg-slate-50 rounded-lg px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Wind className="w-3.5 h-3.5 text-slate-400" />
              <span>환경 민감도</span>
            </div>
            <div className="font-mono-num text-sm font-semibold text-slate-900 mt-0.5">
              {inspectedZone.envSensitivity}
              <span className="text-xs font-normal text-slate-400"> / 100</span>
            </div>
          </div>
          <div className="bg-slate-50 rounded-lg px-3 py-2 col-span-2 sm:col-span-1">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Waves className="w-3.5 h-3.5 text-slate-400" />
              <span>기반 시설</span>
            </div>
            <div className="font-mono-num text-sm font-semibold text-slate-900 mt-0.5">
              {inspectedZone.infrastructure}
              <span className="text-xs font-normal text-slate-400"> / 100</span>
            </div>
          </div>
        </div>

        {/* Quick verdict legend if evaluated */}
        {evaluations.length > 0 && (
          <div className="flex flex-wrap items-center gap-4 mt-2.5 pt-2.5 border-t border-slate-100 text-xs text-slate-600">
            <span className="flex items-center gap-1 text-emerald-700 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> 적합 (75점 이상)
            </span>
            <span className="flex items-center gap-1 text-amber-700 font-medium">
              <AlertTriangle className="w-3.5 h-3.5" /> 조건부 적합 (55~74점)
            </span>
            <span className="flex items-center gap-1 text-red-700 font-medium">
              <XCircle className="w-3.5 h-3.5" /> 부적합 (54점 이하)
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
