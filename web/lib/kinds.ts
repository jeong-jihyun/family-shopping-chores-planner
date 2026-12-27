/* 그룹 종류마다 달라지는 말과 처음 넣어 주는 것. 기능은 모두 같다 (2026-12-27 사용자 선택) */
import { PACK } from './chores.ts';
import { DEFAULT_FAVS } from './shopping.ts';
export type Kind = 'fam' | 'work' | 'friend' | 'meet';
export const KINDS: Kind[] = ['fam', 'work', 'friend', 'meet'];
type Words = { n: string; name: string; me: string; who: string; shop: string; list: string; go: string; todo: string; got: string; task: string; shopSub: string; taskSub: string; place: string };
export const WORDS: Record<Kind, Words> = {
  fam: { n: '가족', name: '우리집', me: '아빠', who: '할머니', shop: '장보기', list: '장 볼 것', go: '장보기 시작', todo: '살 것', got: '담음', task: '집안일', shopSub: '함께 살 물건을 적고 마트에서 체크해요', taskSub: '요일마다 누가 할지 정해요', place: '마트에서' },
  work: { n: '직장', name: '개발 2팀', me: '정 과장', who: '김 대리', shop: '비품', list: '살 비품', go: '사러 가기', todo: '살 것', got: '담음', task: '당번', shopSub: '떨어진 비품을 적고 산 것을 체크해요', taskSub: '탕비실, 회의실 당번을 정해요', place: '비품 사기' },
  friend: { n: '친구', name: '캠핑 친구들', me: '지현', who: '민수', shop: '살 것', list: '살 것', go: '사러 가기', todo: '살 것', got: '담음', task: '할 일', shopSub: '같이 살 것을 적고 나눠 사요', taskSub: '누가 무엇을 할지 정해요', place: '사는 중' },
  meet: { n: '모임', name: '등산 모임', me: '총무', who: '영희', shop: '준비물', list: '챙길 준비물', go: '챙기기 시작', todo: '챙길 것', got: '챙김', task: '역할', shopSub: '챙겨 갈 것을 적고 챙기면 체크해요', taskSub: '총무, 예약 같은 역할을 정해요', place: '챙기는 중' },
};
export const FAVS: Record<Kind, string[]> = {
  fam: DEFAULT_FAVS, work: ['종이컵', 'A4 용지', '믹스커피', '물티슈', '휴지', '건전지'],
  friend: ['생수', '라면', '삼겹살', '음료수', '과자', '얼음', '종이컵'], meet: ['생수', '김밥', '간식', '물티슈', '구급약', '돗자리'],
};
const p = (id: string, name: string, days: number[], time: string, min: number) => ({ id, name, days, time, min });
export const PACKS: Record<Kind, typeof PACK> = {
  fam: PACK,
  work: [p('w1', '탕비실 정리', [0, 2, 4], '09:30', 10), p('w2', '회의실 정리', [0, 1, 2, 3, 4], '18:00', 10), p('w3', '화분 물 주기', [0], '10:00', 5), p('w4', '쓰레기 비우기', [1, 4], '17:30', 10), p('w5', '비품 확인', [4], '16:00', 15)],
  friend: [p('f1', '장소 찾기', [2], '20:00', 30), p('f2', '예약하기', [3], '20:00', 15), p('f3', '운전', [5], '09:00', 60), p('f4', '정산하기', [6], '21:00', 15)],
  meet: [p('t1', '공지 올리기', [0], '20:00', 10), p('t2', '장소 예약', [2], '20:00', 15), p('t3', '출석 확인', [5], '09:00', 10), p('t4', '뒷정리', [5], '17:00', 20), p('t5', '회비 정리', [6], '20:00', 20)],
};
