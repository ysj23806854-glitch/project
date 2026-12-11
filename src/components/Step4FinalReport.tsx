import { useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, FileCheck2, Loader2, RotateCcw } from 'lucide-react';
import { CITY_ZONES, FACILITIES } from '../data/cityData';
import type {
  CandidateEvaluation,
  CandidateSelection,
  FacilityTypeId,
  FinalReportResponse,
} from '../types/inquiry';
import { CharacterAvatar } from './CharacterAvatar';

interface Step4FinalReportProps {
  groupName: string;
  facilityId: FacilityTypeId;
  candidates: CandidateSelection[];
  evaluations: CandidateEvaluation[];
  finalZoneId: string;
  onSelectFinalZone: (zoneId: string) => void;
  mitigationPlan: string;
  onChangeMitigationPlan: (val: string) => void;
  reflection: string;
  onChangeReflection: (val: string) => void;
  taughtConcepts: string[];
  finalReport: FinalReportResponse | null;
  onReportGenerated: (report: FinalReportResponse) => void;
  onBackStep: () => void;
  onResetAll: () => void;
}

export function Step4FinalReport({
  groupName,
  facilityId,
  candidates,
  evaluations,
  finalZoneId,
  onSelectFinalZone,
  mitigationPlan,
  onChangeMitigationPlan,
  reflection,
  onChangeReflection,
  taughtConcepts,
  finalReport,
  onReportGenerated,
  onBackStep,
  onResetAll,
}: Step4FinalReportProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const facility = FACILITIES.find((f) => f.id === facilityId) || FACILITIES[0];

  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!finalZoneId) {
      setErrorMsg('최종 입지를 선택해 주세요.');
      return;
    }
    if (mitigationPlan.trim().length < 8) {
      setErrorMsg('이해관계자 반론을 해결할 보완 대책을 8자 이상 작성해 주세요.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/final-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupName,
          facilityId,
          finalZoneId,
          mitigationPlan,
          reflection,
          candidates,
          taughtConcepts,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '최종 리포트 생성에 실패했습니다.');
      }
      onReportGenerated(data as FinalReportResponse);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '리포트 요청 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
      <div className="pb-3 border-b border-slate-100">
        <div className="text-xs font-medium text-sky-700">
          4단계 · 최종 입지 결정 및 모둠 성찰 리포트
        </div>
        <h2 className="text-lg font-bold text-slate-900 mt-0.5 text-balance">
          우리 모둠의 최종 결정과 갈등 해결 방안을 정리하세요
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
          토론에서 나온 주민·환경단체·시의원의 우려를 어떻게 보완할지 함께 적어주면 토리가 탐구 평가를 작성해 줍니다.
        </p>
      </div>

      <form onSubmit={handleGenerateReport} className="flex flex-col gap-4">
        {/* Final Zone Selection */}
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-2">
            최종 선정 입지 ({facility.name})
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(evaluations.length > 0
              ? evaluations
              : candidates.map((c) => ({ zoneId: c.zoneId, totalScore: null, verdict: null }))
            ).map((item) => {
              const zone = CITY_ZONES.find((z) => z.id === item.zoneId);
              if (!zone) return null;
              const isSelected = finalZoneId === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => onSelectFinalZone(zone.id)}
                  className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-sky-50 border-sky-600 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {zone.code}구역 · {zone.name}
                    </span>
                    {typeof item.totalScore === 'number' && (
                      <span className="font-mono-num text-xs font-bold text-sky-700">
                        {item.totalScore}점
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {zone.districtType}
                    {item.verdict ? ` · ${item.verdict}` : ''}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mitigation Plan */}
        <div>
          <label htmlFor="mitigation-plan" className="block text-xs font-semibold text-slate-700 mb-1.5">
            반론 해결 및 갈등 보완 대책
          </label>
          <textarea
            id="mitigation-plan"
            rows={3}
            value={mitigationPlan}
            onChange={(e) => onChangeMitigationPlan(e.target.value)}
            placeholder="예: 대기오염 측정값을 전광판으로 실시간 공개하고, 소각장 폐열을 활용한 주민 체육센터를 함께 건립하여 님비 갈등을 해소하겠습니다."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600 leading-relaxed"
          />
        </div>

        {/* Student Reflection */}
        <div>
          <label htmlFor="student-reflection" className="block text-xs font-semibold text-slate-700 mb-1.5">
            토리에게 가르쳐주며 새롭게 배운 점 (모둠 소감)
          </label>
          <textarea
            id="student-reflection"
            rows={2}
            value={reflection}
            onChange={(e) => onChangeReflection(e.target.value)}
            placeholder="예: 처음에는 땅값만 보고 골랐는데, 바람 방향과 주민들의 입장을 함께 설득하는 과정이 중요하다는 것을 깨달았습니다."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600 leading-relaxed"
          />
        </div>

        {errorMsg && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackStep}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            토론으로 돌아가기
          </button>

          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 text-sm font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 disabled:opacity-60 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileCheck2 className="w-4 h-4" />
            )}
            {loading ? '최종 탐구 리포트 작성 중...' : '최종 탐구 리포트 받기'}
          </button>
        </div>
      </form>

      {/* Final Evaluation Report Output */}
      {finalReport && (
        <div className="border border-sky-200 bg-sky-50/50 rounded-xl p-4 flex flex-col gap-4 mt-1">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sky-200/70">
            <div className="flex items-center gap-3">
              <CharacterAvatar characterId="tori" size="md" />
              <div>
                <div className="text-xs font-semibold text-sky-800">
                  {groupName || '우리 모둠'} · 최종 탐구 성찰 리포트
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {facility.name} 입지 선정 완료
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-sky-900 bg-white border border-sky-200 rounded-lg px-3 py-1.5">
              <Award className="w-4 h-4 text-sky-700" />
              <span className="text-xs font-medium">개념 탐구 성취도</span>
              <span className="font-mono-num text-sm font-bold">
                {finalReport.conceptMasteryScore}점
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-800 leading-relaxed">{finalReport.summary}</p>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-xs font-bold text-slate-900 mb-2">우리 모둠의 강점</div>
            <ul className="flex flex-col gap-1.5">
              {finalReport.strengths.map((s, idx) => (
                <li key={idx} className="text-xs sm:text-sm text-slate-700 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="text-xs sm:text-sm text-slate-700 bg-white border border-slate-200 rounded-lg p-3.5">
            <span className="font-bold text-slate-900">심화 토론 질문: </span>
            {finalReport.nextInquiryQuestion}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs font-medium text-sky-900 flex-1">
              &ldquo;{finalReport.toriClosingMessage}&rdquo; — 토리 드림
            </p>
            <button
              type="button"
              onClick={onResetAll}
              className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              다른 공공시설로 새 탐구
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
