export type FacilityTypeId =
  | 'incinerator'
  | 'hospital'
  | 'library'
  | 'fire_station'
  | 'water_treatment';

export type FacilityCategory = '혐오·기피 시설(NIMBY)' | '선호·필수 시설(PIMFY)';

export interface FacilityOption {
  id: FacilityTypeId;
  name: string;
  category: FacilityCategory;
  shortDesc: string;
  keyCriteria: string[];
  recommendedConcepts: string[];
  sampleTeachingPrompt: string;
}

export interface CityZone {
  id: string;
  code: string;
  name: string;
  districtType: string;
  summary: string;
  populationDensity: number; // 0-100
  landCost: number; // 0-100
  transitAccess: number; // 0-100
  envSensitivity: number; // 0-100
  infrastructure: number; // 0-100
  windPosition: '바람 상류(북서)' | '바람 중간' | '바람 하류(남동)';
  waterPosition: '맑은강 상류(취수원)' | '맑은강 중류' | '맑은강 하류' | '강 외곽';
  features: string[];
  svgPolygon: string;
  labelX: number;
  labelY: number;
  accentTint: string;
}

export interface CandidateSelection {
  zoneId: string;
  reason: string;
}

export interface ConceptFeedback {
  toriReply: string;
  understoodConcepts: string[];
  missingHint: string;
  teachingProgress: number; // 0-100
}

export interface StakeholderObjection {
  id: string;
  role: '지역 주민 대표' | '환경단체 활동가' | '시의회 예산·도시위원';
  name: string;
  stance: '강력 반대' | '우려 및 조건부 찬성' | '예산·효율 검토 요청';
  concernSummary: string;
  argument: string;
  challengeQuestion: string;
}

export interface CandidateEvaluation {
  zoneId: string;
  totalScore: number;
  verdict: '적합' | '조건부 적합' | '부적합';
  metrics: {
    accessibility: number;
    environmentalSafety: number;
    economicEfficiency: number;
    socialAcceptance: number;
  };
  toriEvaluation: string;
  stakeholders: StakeholderObjection[];
}

export interface EvaluationResponse {
  evaluations: CandidateEvaluation[];
  comparisonTip: string;
}

export interface ChatMessage {
  id: string;
  sender: 'student' | 'tori' | 'resident' | 'ecologist' | 'council';
  speakerName: string;
  roleLabel: string;
  text: string;
  targetZoneId?: string;
  persuasionDelta?: number;
  conceptsApplied?: string[];
  toriCoachNote?: string;
  timestamp: string;
}

export interface DebateTurnResponse {
  speakerRole: string;
  speakerName: string;
  reply: string;
  persuasionDelta: number;
  conceptsApplied: string[];
  toriCoachNote: string;
}

export interface FinalReportResponse {
  summary: string;
  strengths: string[];
  conceptMasteryScore: number;
  nextInquiryQuestion: string;
  toriClosingMessage: string;
}

export type MapLayer = 'base' | 'wind_water' | 'population_transit' | 'land_cost';
export type InquiryStep = 1 | 2 | 3 | 4;
