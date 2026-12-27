/* 룰렛 규칙(순수 함수). 뽑힐 사람을 먼저 고르게 정하고, 바늘이 그 사람 칸에서 멈추도록 돌릴 각도를 계산한다. */
import { CHORE_NAME_MAX, moveOnce, tasksOn, type ChoreState } from './chores.ts';

/** 0부터 n-1까지 고르게 하나. 나머지 때문에 앞 번호가 유리해지지 않게 넘치는 값은 버린다 */
export function pickOne(n: number, next = () => crypto.getRandomValues(new Uint32Array(1))[0]): number {
  const top = Math.floor(2 ** 32 / n) * n; let x = next(); while (x >= top) x = next(); return x % n;
}
/** 지금 각도 rot에서 win번 칸이 위(바늘)에 오는 다음 각도. off는 칸 가운데에서 벗어난 정도(-1~1) */
export const landing = (rot: number, win: number, n: number, off: number, turns = 6) => (Math.ceil(rot / 360) + turns) * 360 + (360 - (win * 360) / n) % 360 + (off * 360 * 0.36) / n;
/** 각도 rot에서 바늘이 가리키는 칸 */
export const pointed = (rot: number, n: number) => ((Math.round(-rot / (360 / n)) % n) + n) % n;

export const checkJob = (name: string) => !name.trim() ? '뽑을 일을 적어 주세요' : name.trim().length > CHORE_NAME_MAX ? `${CHORE_NAME_MAX}자까지 적을 수 있어요` : null;
/** 뽑힌 사람의 오늘 할 일로 넣는다. 오늘 할 일에 이미 있으면 이번 담당만 바꾸고, 없으면 한 번짜리 일로 넣는다 */
export function putJob<H extends ChoreState>(h: H, name: string, who: string, today: string, id: string): H {
  const n = name.trim(), t = tasksOn(h, today).find(x => x.name === n && !x.mark);
  return t ? moveOnce(h, t.key, who) : { ...h, once: [...h.once, { id, date: today, name: n, who }] };
}
