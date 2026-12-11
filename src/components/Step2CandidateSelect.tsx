import { useState } from 'react';
import { ArrowLeft, BarChart3, Loader2, MapPin, Trash2 } from 'lucide-react';
import { CITY_ZONES, FACILITIES } from '../data/cityData';
import type {
  CandidateSelection,
  EvaluationResponse,
  FacilityTypeId,
} from '../types/inquiry';
import { CharacterAvatar } from './CharacterAvatar';

interface Step2CandidateSelectProps {
  groupName: string;
  facilityId: FacilityTypeId;
  candidates: CandidateSelection[];
  onToggleCandidate: (zoneId: string) => void;
  onUpdateReason: (zoneId: string, reason: string) => void;
  onInspectZone: (zoneId: string) => void;
  onBackStep: () => void;
  onEvaluated: (result: EvaluationResponse) => void;
}

export function Step2CandidateSelect({
  groupName,
  facilityId,
  candidates,
  onToggleCandidate,
  onUpdateReason,
  onInspectZone,
  onBackStep,
  onEvaluated,
}: Step2CandidateSelectProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const facility = FACILITIES.find((f) => f.id === facilityId) || FACILITIES[0];

  const handleEvaluate = async () => {
    setErrorMsg(null);
    if (candidates.length === 0) {
      setErrorMsg('왼쪽 지도에서 후보지를 최소 1곳 이상 선택해 주세요. (2~3곳 비교 추천)');
      return;
    }
    const missingReason = candidates.find((c) => c.reason.trim().length < 5);
    if (missingReason) {
      const z = CITY_ZONES.find((zone) => zone.id === missingReason.zoneId);
      setErrorMsg(`${z?.code}구역(${z?.name})을 선택한 간단한 이유를 5자 이상 적어 주세요.`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/evaluate-candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupName,
          facilityId,
          candidates,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '후보지 평가에 실패했습니다.');
      }
      onEvaluated(data as EvaluationResponse);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '후보지 평가 요청 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
      <div className="flex items-start gap-3.5 pb-4 border-b border-slate-100">
        <CharacterAvatar characterId="tori" size="md" />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-sky-700">
            2단계 · 후보지 선정 및 이유 작성
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5 text-balance">
            {facility.name} 후보지를 2~3곳 골라 이유를 적어보세요
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
            왼쪽 지도의 레이어(바람길·인구·지가)를 바꿔가며 비교한 뒤 구역을 추가하세요.
          </p>
        </div>
      </div>

      {/* Quick Zone Adder Pills/Buttons for Easy Mobile & Keyboard Access */}
      <div>
        <div className="text-xs font-semibold text-slate-700 mb-2">
          구역 빠른 선택 ({candidates.length} / 3곳 선택됨)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {CITY_ZONES.map((zone) => {
            const idx = candidates.findIndex((c) => c.zoneId === zone.id);
            const isSelected = idx >= 0;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => {
                  onInspectZone(zone.id);
                  onToggleCandidate(zone.id);
                }}
                className={`px-2.5 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer truncate ${
                  isSelected
                    ? 'bg-sky-50 border-sky-600 text-sky-900 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isSelected ? `[${idx + 1}순위] ` : ''}
                {zone.code}. {zone.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Candidates List + Reason Inputs */}
      <div className="flex flex-col gap-3">
        {candidates.length === 0 ? (
          <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center bg-slate-50/50">
            <MapPin className="w-6 h-6 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">아직 선택된 후보지가 없습니다</p>
            <p className="text-xs text-slate-500 mt-1">
              왼쪽 지도에서 구역을 누르고 &lsquo;이 구역 후보지에 추가&rsquo;를 클릭하거나 위 구역 버튼을 눌러주세요.
            </p>
          </div>
        ) : (
          candidates.map((cand, index) => {
            const zone = CITY_ZONES.find((z) => z.id === cand.zoneId);
            if (!zone) return null;
            return (
              <div
                key={cand.zoneId}
                className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/60 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectZone(zone.id)}
                    className="text-left cursor-pointer"
                  >
                    <span className="text-xs font-bold text-sky-700 mr-1.5">
                      후보 {index + 1}순위
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {zone.code}구역 · {zone.name}
                    </span>
                    <span className="text-xs text-slate-500 ml-2">
                      {zone.windPosition} · 교통 {zone.transitAccess}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleCandidate(zone.id)}
                    aria-label={`${zone.name} 후보지 삭제`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label
                    htmlFor={`reason-${zone.id}`}
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    이 구역을 후보지로 고른 이유 (바람길, 접근성, 비용, 형평성 등)
                  </label>
                  <textarea
                    id={`reason-${zone.id}`}
                    rows={2}
                    value={cand.reason}
                    onChange={(e) => onUpdateReason(zone.id, e.target.value)}
                    placeholder={`예: ${zone.name}은(는) ${zone.features[0]}이고 ${zone.windPosition} 조건이라 적합하다고 생각합니다.`}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {errorMsg && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {errorMsg}
        </p>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={onBackStep}
          className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          이전 단계
        </button>

        <button
          type="button"
          onClick={handleEvaluate}
          disabled={loading}
          className="px-4 py-2.5 text-sm font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 disabled:opacity-60 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <BarChart3 className="w-4 h-4" />
          )}
          {loading ? 'AI 수치 분석 및 이해관계자 소집 중...' : '수치 평가 및 반론 토론 시작'}
        </button>
      </div>
    </div>
  );
}
