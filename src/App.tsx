import { useState } from 'react';
import { CITY_ZONES, FACILITIES } from './data/cityData';
import { CityMapStage } from './components/CityMapStage';
import { Step1ConceptTeach } from './components/Step1ConceptTeach';
import { Step2CandidateSelect } from './components/Step2CandidateSelect';
import { Step3DebatePanel } from './components/Step3DebatePanel';
import { Step4FinalReport } from './components/Step4FinalReport';
import type {
  CandidateEvaluation,
  CandidateSelection,
  ChatMessage,
  ConceptFeedback,
  EvaluationResponse,
  FacilityTypeId,
  FinalReportResponse,
  InquiryStep,
  MapLayer,
} from './types/inquiry';

export default function App() {
  const [step, setStep] = useState<InquiryStep>(1);
  const [groupName, setGroupName] = useState('사회탐구 1모둠');
  const [selectedFacilityId, setSelectedFacilityId] = useState<FacilityTypeId>('incinerator');
  const [conceptExplanation, setConceptExplanation] = useState('');
  const [conceptFeedback, setConceptFeedback] = useState<ConceptFeedback | null>(null);

  const [activeLayer, setActiveLayer] = useState<MapLayer>('base');
  const [inspectedZoneId, setInspectedZoneId] = useState<string>(CITY_ZONES[0].id);
  const [candidates, setCandidates] = useState<CandidateSelection[]>([]);

  const [evaluations, setEvaluations] = useState<CandidateEvaluation[]>([]);
  const [comparisonTip, setComparisonTip] = useState('');
  const [activeDebateZoneId, setActiveDebateZoneId] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [taughtConcepts, setTaughtConcepts] = useState<string[]>([]);

  const [finalZoneId, setFinalZoneId] = useState<string>('');
  const [mitigationPlan, setMitigationPlan] = useState('');
  const [reflection, setReflection] = useState('');
  const [finalReport, setFinalReport] = useState<FinalReportResponse | null>(null);

  const activeFacility = FACILITIES.find((f) => f.id === selectedFacilityId) || FACILITIES[0];

  const handleSelectFacility = (id: FacilityTypeId) => {
    if (id === selectedFacilityId) return;
    setSelectedFacilityId(id);
    setConceptFeedback(null);
    setEvaluations([]);
    setComparisonTip('');
    setChatMessages([]);
    setFinalReport(null);
  };

  const handleConceptEvaluated = (feedback: ConceptFeedback) => {
    setConceptFeedback(feedback);
    if (feedback.understoodConcepts.length > 0) {
      setTaughtConcepts((prev) =>
        Array.from(new Set([...prev, ...feedback.understoodConcepts]))
      );
    }
  };

  const handleToggleCandidate = (zoneId: string) => {
    setCandidates((prev) => {
      const exists = prev.some((c) => c.zoneId === zoneId);
      if (exists) {
        return prev.filter((c) => c.zoneId !== zoneId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), { zoneId, reason: '' }];
      }
      return [...prev, { zoneId, reason: '' }];
    });
  };

  const handleUpdateReason = (zoneId: string, reason: string) => {
    setCandidates((prev) =>
      prev.map((c) => (c.zoneId === zoneId ? { ...c, reason } : c))
    );
  };

  const handleEvaluated = (result: EvaluationResponse) => {
    setEvaluations(result.evaluations);
    setComparisonTip(result.comparisonTip);
    const topZone =
      [...result.evaluations].sort((a, b) => b.totalScore - a.totalScore)[0]?.zoneId ||
      candidates[0]?.zoneId ||
      '';
    setActiveDebateZoneId(topZone);
    setInspectedZoneId(topZone);
    setFinalZoneId(topZone);
    setStep(3);
  };

  const handleSelectDebateZoneTab = (zoneId: string) => {
    setActiveDebateZoneId(zoneId);
    setInspectedZoneId(zoneId);
  };

  const handleAddMessages = (msgs: ChatMessage[]) => {
    setChatMessages((prev) => [...prev, ...msgs]);
  };

  const handleAppliedConcepts = (concepts: string[]) => {
    setTaughtConcepts((prev) => Array.from(new Set([...prev, ...concepts])));
  };

  const handleResetAll = () => {
    setStep(1);
    setConceptExplanation('');
    setConceptFeedback(null);
    setCandidates([]);
    setEvaluations([]);
    setComparisonTip('');
    setActiveDebateZoneId('');
    setChatMessages([]);
    setTaughtConcepts([]);
    setFinalZoneId('');
    setMitigationPlan('');
    setReflection('');
    setFinalReport(null);
    setActiveLayer('base');
    setInspectedZoneId(CITY_ZONES[0].id);
  };

  const navSteps: { id: InquiryStep; label: string; disabled?: boolean }[] = [
    { id: 1, label: '1. 개념 가르치기' },
    { id: 2, label: '2. 후보지 선정' },
    { id: 3, label: '3. 수치·반론 토론', disabled: evaluations.length === 0 },
    { id: 4, label: '4. 최종 리포트', disabled: evaluations.length === 0 && candidates.length === 0 },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setStep(1);
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            새빛시 입지 탐구실
          </a>

          {/* Zone 2: 4 Single-line Step Nav Links */}
          <nav
            aria-label="탐구 단계 이동"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navSteps.map((nav) => {
              const isActive = step === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  disabled={nav.disabled}
                  onClick={() => setStep(nav.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    isActive
                      ? 'border-sky-700 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {nav.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleResetAll}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              새 탐구 시작
            </button>
          </div>
        </div>

        {/* Mobile Step Switcher */}
        <div className="flex md:hidden items-center gap-2 mt-3 pt-2.5 border-t border-slate-100 overflow-x-auto">
          {navSteps.map((nav) => (
            <button
              key={nav.id}
              type="button"
              disabled={nav.disabled}
              onClick={() => setStep(nav.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 disabled:opacity-40 ${
                step === nav.id
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {nav.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Two-Zone Educational Sandbox */}
      <main id="top" className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
        {/* Clean Unboxed Inquiry Context Line (Zero-Pill Metadata) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200 text-xs sm:text-sm text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900">{groupName || '탐구 모둠'}</span>
            <span aria-hidden="true">·</span>
            <span>대상 시설: {activeFacility.name}</span>
            <span aria-hidden="true">·</span>
            <span>{activeFacility.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">선택 후보지 {candidates.length}곳</span>
          </div>

          {taughtConcepts.length > 0 && (
            <div className="text-xs text-sky-800 font-medium">
              활용 개념: {taughtConcepts.slice(0, 4).join(' · ')}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Stage: Interactive Virtual City Map (~58%) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <CityMapStage
              activeLayer={activeLayer}
              onChangeLayer={setActiveLayer}
              inspectedZoneId={inspectedZoneId}
              onInspectZone={(zoneId) => {
                setInspectedZoneId(zoneId);
                if (step === 3 && evaluations.some((e) => e.zoneId === zoneId)) {
                  setActiveDebateZoneId(zoneId);
                }
              }}
              candidates={candidates}
              onToggleCandidate={handleToggleCandidate}
              evaluations={evaluations}
              finalZoneId={step === 4 ? finalZoneId : undefined}
              selectionEnabled={step === 2}
            />
          </div>

          {/* Right Deck: Step-by-Step AI Teaching & Debate Panel (~42%) */}
          <div className="lg:col-span-5">
            {step === 1 && (
              <Step1ConceptTeach
                groupName={groupName}
                onChangeGroupName={setGroupName}
                selectedFacilityId={selectedFacilityId}
                onSelectFacility={handleSelectFacility}
                conceptExplanation={conceptExplanation}
                onChangeExplanation={setConceptExplanation}
                conceptFeedback={conceptFeedback}
                onConceptEvaluated={handleConceptEvaluated}
                onNextStep={() => setStep(2)}
              />
            )}

            {step === 2 && (
              <Step2CandidateSelect
                groupName={groupName}
                facilityId={selectedFacilityId}
                candidates={candidates}
                onToggleCandidate={handleToggleCandidate}
                onUpdateReason={handleUpdateReason}
                onInspectZone={setInspectedZoneId}
                onBackStep={() => setStep(1)}
                onEvaluated={handleEvaluated}
              />
            )}

            {step === 3 && (
              <Step3DebatePanel
                facilityId={selectedFacilityId}
                evaluations={evaluations}
                comparisonTip={comparisonTip}
                activeZoneId={activeDebateZoneId}
                onSelectZoneTab={handleSelectDebateZoneTab}
                chatMessages={chatMessages}
                onAddMessages={handleAddMessages}
                onAppliedConcepts={handleAppliedConcepts}
                onBackStep={() => setStep(2)}
                onNextStep={() => setStep(4)}
              />
            )}

            {step === 4 && (
              <Step4FinalReport
                groupName={groupName}
                facilityId={selectedFacilityId}
                candidates={candidates}
                evaluations={evaluations}
                finalZoneId={finalZoneId}
                onSelectFinalZone={(zId) => {
                  setFinalZoneId(zId);
                  setInspectedZoneId(zId);
                }}
                mitigationPlan={mitigationPlan}
                onChangeMitigationPlan={setMitigationPlan}
                reflection={reflection}
                onChangeReflection={setReflection}
                taughtConcepts={taughtConcepts}
                finalReport={finalReport}
                onReportGenerated={setFinalReport}
                onBackStep={() => setStep(3)}
                onResetAll={handleResetAll}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
