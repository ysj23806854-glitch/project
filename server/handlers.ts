import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { CITY_ZONES, FACILITIES } from '../src/data/cityData';
import type {
  CandidateSelection,
  ChatMessage,
  EvaluationResponse,
} from '../src/types/inquiry';

const MODEL_NAME = 'gemini-4-hydrogen';

export interface ApiRequest {
  method?: string;
  body?: unknown;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY가 설정되지 않았습니다. 환경 변수(Settings > Secrets 또는 Vercel Environment Variables)를 확인해 주세요.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseGeminiJson<T>(rawText: string | undefined, fallbackMsg: string): T {
  if (!rawText) {
    throw new Error(fallbackMsg);
  }
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

function formatErrorResponse(error: unknown): { status: number; message: string } {
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes('GEMINI_API_KEY')) {
    return { status: 400, message: msg };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API 키 인증에 실패했습니다. API 키 설정을 확인해 주세요.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: '현재 API 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.',
    };
  }
  return {
    status: 500,
    message: `AI 응답 생성 중 오류가 발생했습니다: ${msg}`,
  };
}

export function handleHealth(_req: ApiRequest, res: ApiResponse) {
  return res.status(200).json({ ok: true });
}

export async function handleEvaluateConcepts(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  try {
    const { facilityId, groupName, explanation } = (req.body || {}) as {
      facilityId?: string;
      groupName?: string;
      explanation?: string;
    };

    const facility = FACILITIES.find((f) => f.id === facilityId);
    if (!facility) {
      return res.status(400).json({ error: '유효한 공공시설을 선택해 주세요.' });
    }
    if (!explanation || explanation.trim().length < 8) {
      return res.status(400).json({ error: '토리에게 설명할 내용을 8자 이상 작성해 주세요.' });
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `
모둠 이름: ${groupName || '탐구 모둠'}
선정한 공공시설: ${facility.name} (${facility.category})
시설 핵심 기준: ${facility.keyCriteria.join(' / ')}
핵심 학습 개념: ${facility.recommendedConcepts.join(', ')}

학생이 토리에게 가르쳐 준 설명:
"${explanation.trim()}"
      `.trim(),
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: `당신은 '토리'입니다. 도시계획을 배우고 있는 친근하고 호기심 많은 AI 견습 도시계획가 캐릭터입니다.
중·고등학생 모둠이 당신에게 공공시설 입지 선정 원리를 가르쳐 주며 개념을 복습하는 수업 상황입니다.
항상 다정하고 존중하는 한국어 구어체("~군요!", "고마워요!", "아하, 그렇구나!")로 말하되, 학생이 설명한 핵심 개념을 정확히 짚어 칭찬하고, 아직 덜 언급된 개념이 있다면 다음 단계(지도에서 후보지 고르기)에서 살펴볼 수 있도록 부드러운 힌트 1가지를 질문 형식으로 제안하세요.
teachingProgress는 학생 설명의 충실도에 따라 35~100 사이 정수로 부여하세요.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            toriReply: {
              type: Type.STRING,
              description: '토리가 학생의 설명을 듣고 배운 점을 반응하는 2~3문장',
            },
            understoodConcepts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '학생 설명에서 잘 드러난 도시 입지 개념 키워드 1~4개',
            },
            missingHint: {
              type: Type.STRING,
              description: '다음 지도 탐색 단계에서 추가로 생각해보면 좋을 관점 1문장',
            },
            teachingProgress: {
              type: Type.INTEGER,
              description: '학생의 설명으로 토리가 이해한 정도 (0~100)',
            },
          },
          required: ['toriReply', 'understoodConcepts', 'missingHint', 'teachingProgress'],
        },
      },
    });

    const parsed = parseGeminiJson(response.text, '개념 피드백을 생성하지 못했습니다.');
    return res.status(200).json(parsed);
  } catch (error) {
    const formatted = formatErrorResponse(error);
    return res.status(formatted.status).json({ error: formatted.message });
  }
}

export async function handleEvaluateCandidates(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  try {
    const { facilityId, groupName, candidates } = (req.body || {}) as {
      facilityId?: string;
      groupName?: string;
      candidates?: CandidateSelection[];
    };

    const facility = FACILITIES.find((f) => f.id === facilityId);
    if (!facility) {
      return res.status(400).json({ error: '유효한 공공시설이 선택되지 않았습니다.' });
    }
    if (!Array.isArray(candidates) || candidates.length === 0) {
      return res.status(400).json({ error: '최소 1개 이상의 후보지를 선택해 주세요.' });
    }

    const candidateDetails = candidates
      .map((c, idx) => {
        const zone = CITY_ZONES.find((z) => z.id === c.zoneId);
        if (!zone) return null;
        return `
[후보 ${idx + 1}] 구역 ID: ${zone.id} / 구역명: ${zone.code}구역 ${zone.name} (${zone.districtType})
- 구역 특징: ${zone.summary} (${zone.features.join(', ')})
- 수치 데이터: 인구밀도 ${zone.populationDensity}/100, 지가(토지비용) ${zone.landCost}/100, 교통접근성 ${zone.transitAccess}/100, 환경민감도 ${zone.envSensitivity}/100, 기반시설 ${zone.infrastructure}/100
- 자연 조건: ${zone.windPosition}, ${zone.waterPosition}
- 모둠의 선택 이유: "${c.reason}"
        `.trim();
      })
      .filter(Boolean)
      .join('\n\n');

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `
모둠 이름: ${groupName || '탐구 모둠'}
대상 시설: ${facility.name} (${facility.category})
시설 입지 기준:
${facility.keyCriteria.map((k, i) => `${i + 1}. ${k}`).join('\n')}

새빛시 지형 전제:
- 주풍은 북서풍(A, D 구역 쪽에서 C, F 구역 쪽으로 바람이 붊)
- 맑은강은 D(상류·취수원) -> B, E(중류) -> G(하류) 방향으로 흐름

학생들이 제안한 후보지 및 선택 이유:
${candidateDetails}
      `.trim(),
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        systemInstruction: `당신은 교육용 도시 입지 탐구 시뮬레이션의 AI 평가자 '토리'이자 다양한 도시 이해관계자 패널입니다.
학생들이 선택한 각 후보지(zoneId)에 대해 실제 지리·환경·경제·사회 데이터를 냉철하게 반영해 0~100점의 수치 적합도를 산출하세요.
특히 주의할 점:
1. 쓰레기 소각장이나 하수처리장 같은 기피시설(NIMBY)은 주거 밀집지(A, H), 바람 상류(A, D), 상수원 취수원(D)에 놓이면 environmentalSafety와 socialAcceptance 점수를 낮게 평가하고 부적합 또는 조건부 적합 판정을 내리세요. 반대로 바람 하류·산단(C)이나 하류 외곽(G) 등은 장단점을 정밀하게 계산하세요.
2. 종합병원, 소방서, 도서관 같은 선호·필수시설(PIMFY)은 교통 접근성과 인구 수요가 높은 곳이 점수가 높되, 중앙역세권(B)은 지가(economicEfficiency)가 낮아지는 트레이드오프를 반영하세요.
3. 각 후보지마다 반드시 3명의 이해관계자('지역 주민 대표', '환경단체 활동가', '시의회 예산·도시위원')가 등장하여, 학생이 쓴 선택 이유의 허점이나 현실적인 반론·우려사항을 구체적인 구역 특성(바람길, 강 상류, 통학로, 세금, 교통체증 등)을 근거로 제기하고 날카로운 질문(challengeQuestion)을 던지세요.
4. 한국어로 명확하고 교육적인 어조를 유지하세요.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            evaluations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  zoneId: { type: Type.STRING },
                  totalScore: { type: Type.INTEGER, description: '0~100 종합 적합도 점수' },
                  verdict: {
                    type: Type.STRING,
                    description: '적합, 조건부 적합, 부적합 중 정확히 하나',
                  },
                  metrics: {
                    type: Type.OBJECT,
                    properties: {
                      accessibility: { type: Type.INTEGER, description: '교통·이용 접근성 점수 0~100' },
                      environmentalSafety: { type: Type.INTEGER, description: '환경·안전성 점수 0~100' },
                      economicEfficiency: { type: Type.INTEGER, description: '부지 비용·경제성 점수 0~100' },
                      socialAcceptance: { type: Type.INTEGER, description: '주민 수용성·형평성 점수 0~100' },
                    },
                    required: [
                      'accessibility',
                      'environmentalSafety',
                      'economicEfficiency',
                      'socialAcceptance',
                    ],
                  },
                  toriEvaluation: {
                    type: Type.STRING,
                    description: '토리가 수치 산출 이유와 학생 이유에 대한 피드백을 설명하는 2~3문장',
                  },
                  stakeholders: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        role: {
                          type: Type.STRING,
                          description: '지역 주민 대표, 환경단체 활동가, 시의회 예산·도시위원 중 하나',
                        },
                        name: { type: Type.STRING, description: '이해관계자 이름 (예: 김현주 주민대표)' },
                        stance: {
                          type: Type.STRING,
                          description: '강력 반대, 우려 및 조건부 찬성, 예산·효율 검토 요청 중 하나',
                        },
                        concernSummary: { type: Type.STRING, description: '핵심 쟁점 한 줄 요약' },
                        argument: {
                          type: Type.STRING,
                          description: '구역 특성과 학생 이유를 겨냥한 구체적인 반론 2~3문장',
                        },
                        challengeQuestion: {
                          type: Type.STRING,
                          description: '학생 모둠에게 답을 요구하는 구체적 질문 1문장',
                        },
                      },
                      required: [
                        'id',
                        'role',
                        'name',
                        'stance',
                        'concernSummary',
                        'argument',
                        'challengeQuestion',
                      ],
                    },
                  },
                },
                required: [
                  'zoneId',
                  'totalScore',
                  'verdict',
                  'metrics',
                  'toriEvaluation',
                  'stakeholders',
                ],
              },
            },
            comparisonTip: {
              type: Type.STRING,
              description: '여러 후보지를 비교하며 토론할 때 토리가 제안하는 핵심 포인트 1~2문장',
            },
          },
          required: ['evaluations', 'comparisonTip'],
        },
      },
    });

    const parsed = parseGeminiJson<EvaluationResponse>(
      response.text,
      '후보지 평가 결과를 생성하지 못했습니다.',
    );
    return res.status(200).json(parsed);
  } catch (error) {
    const formatted = formatErrorResponse(error);
    return res.status(formatted.status).json({ error: formatted.message });
  }
}

export async function handleDebateTurn(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  try {
    const {
      facilityId,
      zoneId,
      targetRole,
      studentMessage,
      evaluation,
      history,
    } = (req.body || {}) as {
      facilityId?: string;
      zoneId?: string;
      targetRole?: 'tori' | 'resident' | 'ecologist' | 'council';
      studentMessage?: string;
      evaluation?: EvaluationResponse['evaluations'][number];
      history?: ChatMessage[];
    };

    const facility = FACILITIES.find((f) => f.id === facilityId);
    const zone = CITY_ZONES.find((z) => z.id === zoneId);
    if (!facility || !zone) {
      return res.status(400).json({ error: '시설 또는 구역 정보가 올바르지 않습니다.' });
    }
    if (!studentMessage || studentMessage.trim().length < 2) {
      return res.status(400).json({ error: '답변이나 반론 내용을 입력해 주세요.' });
    }

    const roleMeta = {
      tori: { label: '토리 (AI 도시탐구 파트너)', name: '토리' },
      resident: { label: '지역 주민 대표', name: '김현주 주민대표' },
      ecologist: { label: '환경단체 활동가', name: '이서연 환경활동가' },
      council: { label: '시의회 예산·도시위원', name: '박정훈 시의원' },
    }[targetRole || 'tori'];

    const recentHistory = (history || [])
      .slice(-6)
      .map((m) => `[${m.speakerName} (${m.roleLabel})]: ${m.text}`)
      .join('\n');

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `
시설: ${facility.name} (${facility.category})
현재 논의 중인 후보지: ${zone.code}구역 ${zone.name} (${zone.districtType})
구역 정보: ${zone.summary}, ${zone.windPosition}, ${zone.waterPosition}, 인구밀도 ${zone.populationDensity}, 지가 ${zone.landCost}, 교통 ${zone.transitAccess}, 환경민감도 ${zone.envSensitivity}
현재 적합도 평가 점수: ${evaluation ? `${evaluation.totalScore}점 (${evaluation.verdict})` : '평가 진행 중'}

최근 대화 내역:
${recentHistory || '(첫 발언)'}

학생이 방금 보낸 메시지 (대상: ${roleMeta.label}):
"${studentMessage.trim()}"
      `.trim(),
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: `당신은 교육용 도시 입지 토론 시뮬레이션에서 '${roleMeta.label}' 역할을 맡았습니다.
- 만약 대상이 '토리'라면: 학생이 당신(토리)을 가르치거나 질문하고 있습니다. 토리답게 친근하고 호기심 어린 어조로 학생의 설명에서 배운 점을 정리하고, 한 걸음 더 깊게 생각할 질문을 건네세요.
- 만약 대상이 '지역 주민 대표', '환경단체 활동가', '시의회 예산·도시위원' 중 한 명이라면: 해당 이해관계자의 입장에서 학생의 해명과 대안을 진지하게 검토하세요. 학생이 구체적인 보완책(예: 첨단 필터 설치, 주민 편익시설·수영장 제공, 지하화, 셔틀버스/환승 연계, 단계적 예산 집행 등)을 근거 있게 제시했다면 설득당하는 모습을 보이며 positive persuasionDelta(5~15)를 주세요. 반대로 근거가 부족하거나 현실성이 떨어지면 왜 아직 납득하기 어려운지 정중하지만 논리적으로 재반론하세요(persuasionDelta -5~3).
- 동시에 toriCoachNote에는 토리가 학생 귀에 속삭여주는 것처럼 "방금 어떤 개념을 잘 활용했는지 / 다음에 보완하면 좋을 점"을 1문장으로 적어주세요.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            speakerRole: { type: Type.STRING },
            speakerName: { type: Type.STRING },
            reply: {
              type: Type.STRING,
              description: '선택한 화자의 자연스러운 한국어 대화 응답 2~4문장',
            },
            persuasionDelta: {
              type: Type.INTEGER,
              description: '설득력 변화 점수 (-5 ~ +15)',
            },
            conceptsApplied: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '학생 답변에서 활용된 핵심 개념 키워드 0~3개',
            },
            toriCoachNote: {
              type: Type.STRING,
              description: '토리가 학생에게 주는 학습 코칭 한 줄 조언',
            },
          },
          required: [
            'speakerRole',
            'speakerName',
            'reply',
            'persuasionDelta',
            'conceptsApplied',
            'toriCoachNote',
          ],
        },
      },
    });

    const parsed = parseGeminiJson(response.text, '토론 응답을 생성하지 못했습니다.');
    return res.status(200).json(parsed);
  } catch (error) {
    const formatted = formatErrorResponse(error);
    return res.status(formatted.status).json({ error: formatted.message });
  }
}

export async function handleFinalReport(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  try {
    const {
      groupName,
      facilityId,
      finalZoneId,
      mitigationPlan,
      reflection,
      candidates,
      taughtConcepts,
    } = (req.body || {}) as {
      groupName?: string;
      facilityId?: string;
      finalZoneId?: string;
      mitigationPlan?: string;
      reflection?: string;
      candidates?: CandidateSelection[];
      taughtConcepts?: string[];
    };

    const facility = FACILITIES.find((f) => f.id === facilityId);
    const finalZone = CITY_ZONES.find((z) => z.id === finalZoneId);
    if (!facility || !finalZone) {
      return res.status(400).json({ error: '최종 입지와 시설 정보를 확인해 주세요.' });
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `
모둠명: ${groupName || '탐구 모둠'}
공공시설: ${facility.name} (${facility.category})
검토한 후보지 수: ${(candidates || []).length}개
최종 선택한 입지: ${finalZone.code}구역 ${finalZone.name} (${finalZone.districtType})
구역 특성: ${finalZone.summary} / ${finalZone.windPosition} / ${finalZone.waterPosition}
갈등 해결 및 보완 대책: "${mitigationPlan || '미작성'}"
학생 탐구 소감: "${reflection || '미작성'}"
수업 중 활용한 개념 키워드: ${(taughtConcepts || []).join(', ') || '없음'}
      `.trim(),
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: `당신은 '토리'입니다. 모둠이 탐구 수업을 마치고 최종 입지와 갈등 해결 대책을 확정했습니다.
학생들이 스스로 지식을 설명(AI 가르치기)하고 다각도의 반론을 거쳐 의사결정을 내린 과정을 격려하고, 지리·도시계획 개념 성취도를 따뜻하면서도 구체적으로 평가해 주세요.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: '모둠의 최종 입지 결정과 보완 대책에 대한 종합 평가 2~3문장',
            },
            strengths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '이번 탐구에서 모둠이 특히 잘한 점 2~3가지',
            },
            conceptMasteryScore: {
              type: Type.INTEGER,
              description: '개념 활용 및 다각도 사고 종합 점수 (60~100)',
            },
            nextInquiryQuestion: {
              type: Type.STRING,
              description: '수업 후 더 생각해볼 심화 탐구 질문 1문장',
            },
            toriClosingMessage: {
              type: Type.STRING,
              description: '토리가 모둠에게 전하는 다정한 감사 및 마무리 인사 1~2문장',
            },
          },
          required: [
            'summary',
            'strengths',
            'conceptMasteryScore',
            'nextInquiryQuestion',
            'toriClosingMessage',
          ],
        },
      },
    });

    const parsed = parseGeminiJson(response.text, '최종 리포트를 생성하지 못했습니다.');
    return res.status(200).json(parsed);
  } catch (error) {
    const formatted = formatErrorResponse(error);
    return res.status(formatted.status).json({ error: formatted.message });
  }
}
