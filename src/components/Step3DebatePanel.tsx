import { useState, useRef } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  XCircle,
} from 'lucide-react';
import { CITY_ZONES } from '../data/cityData';
import type {
  CandidateEvaluation,
  ChatMessage,
  DebateTurnResponse,
  FacilityTypeId,
  StakeholderObjection,
} from '../types/inquiry';
import { CharacterAvatar } from './CharacterAvatar';

interface Step3DebatePanelProps {
  facilityId: FacilityTypeId;
  evaluations: CandidateEvaluation[];
  comparisonTip: string;
  activeZoneId: string;
  onSelectZoneTab: (zoneId: string) => void;
  chatMessages: ChatMessage[];
  onAddMessages: (msgs: ChatMessage[]) => void;
  onAppliedConcepts: (concepts: string[]) => void;
  onBackStep: () => void;
  onNextStep: () => void;
}

type SpeakerTarget = 'tori' | 'resident' | 'ecologist' | 'council';

function mapRoleToAvatarId(role: StakeholderObjection['role']): 'resident' | 'ecologist' | 'council' {
  if (role.includes('주민')) return 'resident';
  if (role.includes('환경')) return 'ecologist';
  return 'council';
}

export function Step3DebatePanel({
  facilityId,
  evaluations,
  comparisonTip,
  activeZoneId,
  onSelectZoneTab,
  chatMessages,
  onAddMessages,
  onAppliedConcepts,
  onBackStep,
  onNextStep,
}: Step3DebatePanelProps) {
  const [targetSpeaker, setTargetSpeaker] = useState<SpeakerTarget>('resident');
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const currentEval =
    evaluations.find((e) => e.zoneId === activeZoneId) || evaluations[0];
  const currentZone = CITY_ZONES.find((z) => z.id === currentEval?.zoneId);

  if (!currentEval || !currentZone) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
        <p className="text-sm text-slate-600">
          아직 평가된 후보지가 없습니다. 2단계에서 후보지를 선택해 주세요.
        </p>
        <button
          type="button"
          onClick={onBackStep}
          className="mt-3 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg cursor-pointer"
        >
          2단계로 이동
        </button>
      </div>
    );
  }

  const verdictStyle = {
    적합: {
      text: 'text-emerald-800',
      bg: 'bg-emerald-50 border-emerald-200',
      Icon: CheckCircle2,
    },
    '조건부 적합': {
      text: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200',
      Icon: AlertTriangle,
    },
    부적합: {
      text: 'text-red-800',
      bg: 'bg-red-50 border-red-200',
      Icon: XCircle,
    },
  }[currentEval.verdict] || {
    text: 'text-amber-800',
    bg: 'bg-amber-50 border-amber-200',
    Icon: AlertTriangle,
  };

  const VerdictIcon = verdictStyle.Icon;

  const metricRows = [
    { label: '교통·이용 접근성', value: currentEval.metrics.accessibility },
    { label: '환경·안전성', value: currentEval.metrics.environmentalSafety },
    { label: '부지·경제 효율성', value: currentEval.metrics.economicEfficiency },
    { label: '주민 수용성·형평성', value: currentEval.metrics.socialAcceptance },
  ];

  const zoneMessages = chatMessages.filter(
    (m) => !m.targetZoneId || m.targetZoneId === currentEval.zoneId
  );

  const handleFocusStakeholder = (role: StakeholderObjection['role']) => {
    setTargetSpeaker(mapRoleToAvatarId(role));
    inputRef.current?.focus();
  };

  const handleSendDebate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = inputText.trim();
    if (trimmed.length < 2) {
      setErrorMsg('상대방에게 전할 근거나 대안을 입력해 주세요.');
      return;
    }

    const studentMsg: ChatMessage = {
      id: `stu-${Date.now()}`,
      sender: 'student',
      speakerName: '우리 모둠',
      roleLabel: '학생 도시계획단',
      text: trimmed,
      targetZoneId: currentEval.zoneId,
      timestamp: new Date().toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    onAddMessages([studentMsg]);
    setInputText('');
    setSending(true);

    try {
      const res = await fetch('/api/debate-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          facilityId,
          zoneId: currentEval.zoneId,
          targetRole: targetSpeaker,
          studentMessage: trimmed,
          evaluation: currentEval,
          history: [...zoneMessages, studentMsg],
        }),
      });
      const data = (await res.json()) as DebateTurnResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || '토론 응답을 받지 못했습니다.');
      }

      if (data.conceptsApplied?.length) {
        onAppliedConcepts(data.conceptsApplied);
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: targetSpeaker,
        speakerName: data.speakerName,
        roleLabel: data.speakerRole,
        text: data.reply,
        targetZoneId: currentEval.zoneId,
        persuasionDelta: data.persuasionDelta,
        conceptsApplied: data.conceptsApplied,
        toriCoachNote: data.toriCoachNote,
        timestamp: new Date().toLocaleTimeString('ko-KR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      onAddMessages([aiMsg]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '대화 전송 중 오류가 발생했습니다.');
    } finally {
      setSending(false);
    }
  };

  const speakerOptions: { id: SpeakerTarget; label: string }[] = [
    { id: 'resident', label: '김현주 주민대표' },
    { id: 'ecologist', label: '이서연 환경활동가' },
    { id: 'council', label: '박정훈 시의원' },
    { id: 'tori', label: '토리 (AI 파트너)' },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
      {/* Step Header */}
      <div className="pb-3 border-b border-slate-100">
        <div className="text-xs font-medium text-sky-700">
          3단계 · 수치 적합도 검증 및 이해관계자 다각도 토론
        </div>
        <h2 className="text-lg font-bold text-slate-900 mt-0.5 text-balance">
          후보지별 점수를 확인하고 이해관계자의 반론을 설득해 보세요
        </h2>
        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{comparisonTip}</p>
      </div>

      {/* Candidate Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg overflow-x-auto">
        {evaluations.map((ev) => {
          const z = CITY_ZONES.find((zone) => zone.id === ev.zoneId);
          const isActive = ev.zoneId === currentEval.zoneId;
          return (
            <button
              key={ev.zoneId}
              type="button"
              onClick={() => onSelectZoneTab(ev.zoneId)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>
                {z?.code}. {z?.name}
              </span>
              <span className="font-mono-num text-sky-700">{ev.totalScore}점</span>
            </button>
          );
        })}
      </div>

      {/* Numeric Score & Tori Evaluation */}
      <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500">
              {currentZone.code}구역 · {currentZone.districtType}
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="font-mono-num text-3xl font-bold text-slate-900">
                {currentEval.totalScore}
              </span>
              <span className="text-xs text-slate-500 font-medium">/ 100점 종합 적합도</span>
            </div>
          </div>

          <div
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${verdictStyle.bg} ${verdictStyle.text}`}
          >
            <VerdictIcon className="w-4 h-4 shrink-0" />
            <span>판정: {currentEval.verdict}</span>
          </div>
        </div>

        {/* 4 Metric Breakdown Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {metricRows.map((m) => (
            <div key={m.label} className="bg-white border border-slate-200 rounded-md px-3 py-2">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-600 font-medium">{m.label}</span>
                <span className="font-mono-num font-bold text-slate-900">{m.value}점</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    m.value >= 75
                      ? 'bg-emerald-600'
                      : m.value >= 55
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, m.value))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-3 pt-2 border-t border-slate-200/70">
          <CharacterAvatar characterId="tori" size="sm" />
          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <span className="font-semibold text-slate-900">토리의 분석: </span>
            {currentEval.toriEvaluation}
          </div>
        </div>
      </div>

      {/* Multi-Stakeholder Counterarguments */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            이해관계자별 반론 및 제기된 문제점
          </h3>
          <span className="text-xs text-slate-500">클릭하여 직접 답변해 보세요</span>
        </div>

        <div className="flex flex-col gap-2.5">
          {currentEval.stakeholders.map((st) => {
            const avatarId = mapRoleToAvatarId(st.role);
            return (
              <div
                key={st.id}
                className="border border-slate-200 rounded-lg p-3.5 bg-white flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CharacterAvatar characterId={avatarId} size="sm" />
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {st.name}
                        <span className="font-normal text-slate-500 ml-1.5">· {st.role}</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        입장: <span className="font-medium text-slate-700">{st.stance}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{st.concernSummary}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {st.argument}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <p className="text-xs font-semibold text-sky-900 flex-1 min-w-[200px]">
                    Q. {st.challengeQuestion}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleFocusStakeholder(st.role)}
                    className="px-3 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    이 반론에 답변하기
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Gemini Debate & Teach-Back Chat */}
      <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50/40">
        <div className="px-4 py-2.5 bg-slate-100/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <MessageSquare className="w-4 h-4 text-sky-700" />
            <span>실시간 공청회 · AI에게 대안 설명하기</span>
          </div>
          <span className="text-[11px] text-slate-500">
            {currentZone.code}구역({currentZone.name}) 토론방
          </span>
        </div>

        {/* Message History */}
        <div className="p-3.5 max-h-72 overflow-y-auto flex flex-col gap-3 bg-white">
          {zoneMessages.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">
              아래 대화 상대를 선택하고 우리 모둠의 설득 논리나 문제 해결 대책을 입력해 보세요.
              (예: &ldquo;주민 여러분, 최신 소각 필터를 설치하고 폐열로 주민 온수 수영장을 무료 운영하겠습니다.&rdquo;)
            </p>
          ) : (
            zoneMessages.map((msg) => {
              const isStudent = msg.sender === 'student';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${isStudent ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.sender !== 'student' && (
                    <CharacterAvatar
                      characterId={msg.sender}
                      size="sm"
                    />
                  )}
                  <div
                    className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-xs sm:text-sm ${
                      isStudent
                        ? 'bg-sky-700 text-white'
                        : 'bg-slate-50 border border-slate-200 text-slate-800'
                    }`}
                  >
                    <div
                      className={`flex flex-wrap items-center gap-2 text-[11px] mb-1 ${
                        isStudent ? 'text-sky-100' : 'text-slate-500'
                      }`}
                    >
                      <span className="font-semibold">{msg.speakerName}</span>
                      <span>· {msg.roleLabel}</span>
                      {typeof msg.persuasionDelta === 'number' && (
                        <span
                          className={`font-mono-num font-semibold ${
                            msg.persuasionDelta >= 5
                              ? 'text-emerald-700'
                              : msg.persuasionDelta > 0
                              ? 'text-sky-700'
                              : 'text-amber-700'
                          }`}
                        >
                          · 설득력 {msg.persuasionDelta >= 0 ? `+${msg.persuasionDelta}` : msg.persuasionDelta}
                        </span>
                      )}
                    </div>

                    <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                    {msg.toriCoachNote && (
                      <div className="mt-2 pt-2 border-t border-slate-200 text-[11px] text-sky-900">
                        <span className="font-semibold">토리 코칭: </span>
                        {msg.toriCoachNote}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Chat Composer */}
        <form onSubmit={handleSendDebate} className="p-3 border-t border-slate-200 bg-slate-50 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] font-semibold text-slate-600 mr-1">대화 상대:</span>
            {speakerOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTargetSpeaker(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  targetSpeaker === opt.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-2.5 py-1.5">
              {errorMsg}
            </p>
          )}

          <div className="flex gap-2 items-end">
            <textarea
              ref={inputRef}
              rows={2}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSendDebate(e);
                }
              }}
              placeholder="반론에 대한 해결 대책이나 토리에게 가르칠 논리를 입력하세요 (Enter 전송)"
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2.5 text-sm font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 disabled:opacity-60 transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer h-[44px]"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              전송
            </button>
          </div>
        </form>
      </div>

      {/* Step Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={onBackStep}
          className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          후보지 수정
        </button>

        <button
          type="button"
          onClick={onNextStep}
          className="px-4 py-2.5 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          4단계: 최종 입지 확정하기
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
