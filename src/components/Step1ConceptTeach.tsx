import { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Loader2, Send, Sparkles } from 'lucide-react';
import { CORE_CONCEPT_CARDS, FACILITIES } from '../data/cityData';
import type { ConceptFeedback, FacilityTypeId } from '../types/inquiry';
import { CharacterAvatar } from './CharacterAvatar';

interface Step1ConceptTeachProps {
  groupName: string;
  onChangeGroupName: (name: string) => void;
  selectedFacilityId: FacilityTypeId;
  onSelectFacility: (id: FacilityTypeId) => void;
  conceptExplanation: string;
  onChangeExplanation: (text: string) => void;
  conceptFeedback: ConceptFeedback | null;
  onConceptEvaluated: (feedback: ConceptFeedback) => void;
  onNextStep: () => void;
}

export function Step1ConceptTeach({
  groupName,
  onChangeGroupName,
  selectedFacilityId,
  onSelectFacility,
  conceptExplanation,
  onChangeExplanation,
  conceptFeedback,
  onConceptEvaluated,
  onNextStep,
}: Step1ConceptTeachProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConceptGuide, setShowConceptGuide] = useState(false);

  const activeFacility = FACILITIES.find((f) => f.id === selectedFacilityId) || FACILITIES[0];

  const handleTeachTori = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (conceptExplanation.trim().length < 8) {
      setErrorMsg('토리에게 설명할 핵심 원리를 8자 이상 작성해 주세요.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/evaluate-concepts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          facilityId: selectedFacilityId,
          groupName,
          explanation: conceptExplanation,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '개념 확인 중 오류가 발생했습니다.');
      }
      onConceptEvaluated(data as ConceptFeedback);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '요청에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
      {/* Header with Tori Mascot */}
      <div className="flex items-start gap-3.5 pb-4 border-b border-slate-100">
        <CharacterAvatar characterId="tori" size="lg" />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-sky-700">
            1단계 · 개념 복습 및 AI 가르치기
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5 text-balance">
            견습 도시계획가 토리에게 입지 원리를 알려주세요
          </h2>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            토리는 새빛시 지도는 볼 줄 알지만 공공시설을 어디에 지어야 할지는 아직 배우는 중이에요.
            모둠에서 탐구할 시설을 고르고, 핵심 원리를 토리에게 설명해 주세요.
          </p>
        </div>
      </div>

      {/* Group Name & Facility Selection */}
      <div className="grid grid-cols-1 gap-4">
        <div>
          <label htmlFor="group-name-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
            모둠 이름
          </label>
          <input
            id="group-name-input"
            type="text"
            value={groupName}
            onChange={(e) => onChangeGroupName(e.target.value)}
            placeholder="예: 2학년 3반 1모둠"
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:bg-white"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-700">탐구할 공공시설 선택</span>
            <button
              type="button"
              onClick={() => setShowConceptGuide((v) => !v)}
              className="text-xs font-medium text-sky-700 hover:text-sky-900 flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {showConceptGuide ? '개념 카드 접기' : '핵심 개념 복습하기'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {FACILITIES.map((facility) => {
              const isSelected = facility.id === selectedFacilityId;
              return (
                <button
                  key={facility.id}
                  type="button"
                  onClick={() => onSelectFacility(facility.id)}
                  className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-sky-50/70 border-sky-600 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {facility.name}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    {facility.category}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Collapsible Concept Cards */}
      {showConceptGuide && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CORE_CONCEPT_CARDS.map((card) => (
            <div key={card.term} className="bg-white border border-slate-200 rounded-md p-3">
              <div className="text-xs font-bold text-slate-900">{card.term}</div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{card.summary}</p>
            </div>
          ))}
        </div>
      )}

      {/* Selected Facility Summary */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-900">{activeFacility.name} 탐구 포인트</span>
          <span className="text-xs text-slate-500">
            {activeFacility.recommendedConcepts.join(' · ')}
          </span>
        </div>
        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{activeFacility.shortDesc}</p>
      </div>

      {/* Teaching Form */}
      <form onSubmit={handleTeachTori} className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="concept-teach-textarea" className="text-xs font-semibold text-slate-800">
            토리에게 이 시설의 입지 조건 설명해주기
          </label>
          <button
            type="button"
            onClick={() => onChangeExplanation(activeFacility.sampleTeachingPrompt)}
            className="text-xs font-medium text-slate-600 hover:text-sky-700 underline underline-offset-2 cursor-pointer whitespace-nowrap"
          >
            설명 예시 불러오기
          </button>
        </div>

        <textarea
          id="concept-teach-textarea"
          rows={3}
          value={conceptExplanation}
          onChange={(e) => onChangeExplanation(e.target.value)}
          placeholder={`예: 토리야, ${activeFacility.name}은(는) 우리 도시에 꼭 필요하지만 입지를 정할 때 ... 점을 가장 먼저 고려해야 해.`}
          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600 leading-relaxed"
        />

        {errorMsg && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 text-sm font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 disabled:opacity-60 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {loading ? '토리가 필기하는 중...' : '토리에게 설명 들려주기'}
          </button>

          <button
            type="button"
            onClick={onNextStep}
            className="px-4 py-2.5 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            2단계: 후보지 고르기
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Tori Feedback Result */}
      {conceptFeedback && (
        <div className="bg-sky-50/60 border border-sky-200 rounded-lg p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-900">
              <Sparkles className="w-4 h-4 text-sky-700" />
              <span>토리의 학습 노트</span>
            </div>
            <div className="text-xs font-semibold text-sky-800 font-mono-num">
              토리 이해도 {conceptFeedback.teachingProgress}%
            </div>
          </div>

          <div className="w-full h-1.5 bg-sky-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-600 transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, conceptFeedback.teachingProgress))}%` }}
            />
          </div>

          <p className="text-sm text-slate-800 leading-relaxed">{conceptFeedback.toriReply}</p>

          {conceptFeedback.understoodConcepts.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>잘 설명한 개념: {conceptFeedback.understoodConcepts.join(' · ')}</span>
            </div>
          )}

          <div className="text-xs text-slate-600 pt-2 border-t border-sky-200/70">
            <span className="font-semibold text-slate-800">토리의 다음 질문: </span>
            {conceptFeedback.missingHint}
          </div>
        </div>
      )}
    </div>
  );
}
