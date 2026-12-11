export interface CharacterAvatarInfo {
  id: 'tori' | 'resident' | 'ecologist' | 'council';
  src: string;
  alt: string;
  name: string;
  roleTitle: string;
  accentBg: string;
  accentText: string;
}

export const CHARACTER_AVATARS: Record<CharacterAvatarInfo['id'], CharacterAvatarInfo> = {
  tori: {
    id: 'tori',
    src: '/src/assets/images/tori_ai_mascot_1795142487859.jpg',
    alt: '도시계획 탐구 AI 파트너 토리 일러스트',
    name: '토리',
    roleTitle: 'AI 견습 도시계획가',
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-800',
  },
  resident: {
    id: 'resident',
    src: '/src/assets/images/stakeholder_resident_1795142487612.jpg',
    alt: '지역 주민 대표 일러스트',
    name: '김현주',
    roleTitle: '지역 주민 대표',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-800',
  },
  ecologist: {
    id: 'ecologist',
    src: '/src/assets/images/stakeholder_ecologist_1795142489040.jpg',
    alt: '환경단체 활동가 일러스트',
    name: '이서연',
    roleTitle: '환경단체 활동가',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-800',
  },
  council: {
    id: 'council',
    src: '/src/assets/images/stakeholder_council_1795142488334.jpg',
    alt: '시의회 예산·도시위원 일러스트',
    name: '박정훈',
    roleTitle: '시의회 예산·도시위원',
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-800',
  },
};
