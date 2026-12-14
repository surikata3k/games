/** Random questions for Math Race. Every answer is a whole number ≥ 0 and every division is exact. */
export type Op = 'add' | 'sub' | 'mul' | 'div' | 'mix';
export type Carry = 'without' | 'with' | 'both';
export type Level = 1 | 2 | 3;

export interface Question {
  /** Uses × and ÷; the screen swaps ÷ for ":" in Catalan. */
  text: string;
  answer: number;
  op: Op;
}

const rand = (min: number, max: number): number => min + Math.floor(Math.random() * (max - min + 1));
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

const digits = (n: number): number[] => String(n).split('').reverse().map(Number);

/** True when adding a + b needs at least one carry ("portar"). */
export function addCarries(a: number, b: number): boolean {
  const da = digits(a);
  const db = digits(b);
  let carry = 0;
  for (let i = 0; i < Math.max(da.length, db.length); i++) {
    const s = (da[i] ?? 0) + (db[i] ?? 0) + carry;
    if (s >= 10) return true;
    carry = 0;
  }
  return false;
}

/** True when a − b needs at least one borrow ("portar" in a subtraction). */
export function subBorrows(a: number, b: number): boolean {
  const da = digits(a);
  const db = digits(b);
  return db.some((d, i) => d > (da[i] ?? 0));
}

const carryOk = (needs: boolean, carry: Carry): boolean =>
  carry === 'both' || (carry === 'with' ? needs : !needs);

function addition(level: Level, carry: Carry): Question {
  for (let i = 0; i < 500; i++) {
    let a: number, b: number;
    if (level === 1) {
      a = rand(1, 18);
      b = rand(1, 20 - a);
    } else if (level === 2) {
      a = rand(10, 89);
      b = Math.random() < 0.3 ? rand(2, 9) : rand(10, 99 - a);
    } else {
      a = rand(100, 899);
      b = Math.random() < 0.3 ? rand(10, 99) : rand(100, 999 - a);
    }
    if (b < 1 || a + b > [20, 100, 1000][level - 1]) continue;
    if (!carryOk(addCarries(a, b), carry)) continue;
    return { text: `${a} + ${b}`, answer: a + b, op: 'add' };
  }
  return { text: '2 + 3', answer: 5, op: 'add' };
}

function subtraction(level: Level, carry: Carry): Question {
  for (let i = 0; i < 500; i++) {
    let a: number, b: number;
    if (level === 1) {
      a = rand(3, 20);
      b = rand(1, a - 1);
    } else if (level === 2) {
      a = rand(20, 99);
      b = Math.random() < 0.3 ? rand(2, 9) : rand(10, a - 1);
    } else {
      a = rand(200, 999);
      b = Math.random() < 0.3 ? rand(10, 99) : rand(100, a - 1);
    }
    if (b < 1 || b >= a) continue;
    if (!carryOk(subBorrows(a, b), carry)) continue;
    return { text: `${a} − ${b}`, answer: a - b, op: 'sub' };
  }
  return { text: '9 − 4', answer: 5, op: 'sub' };
}

const TABLES: Record<Level, number[]> = { 1: [2, 5, 10], 2: [2, 3, 4, 5, 6, 7, 8, 9, 10], 3: [2, 3, 4, 5, 6, 7, 8, 9] };

function multiplication(level: Level): Question {
  if (level === 3) {
    const a = rand(12, 99);
    const b = pick(TABLES[3]);
    return { text: `${a} × ${b}`, answer: a * b, op: 'mul' };
  }
  const t = pick(TABLES[level]);
  const n = rand(1, 10);
  return Math.random() < 0.5
    ? { text: `${t} × ${n}`, answer: t * n, op: 'mul' }
    : { text: `${n} × ${t}`, answer: t * n, op: 'mul' };
}

function division(level: Level): Question {
  const d = pick(TABLES[level]);
  const q = level === 3 ? rand(11, 40) : rand(1, 10);
  return { text: `${d * q} ÷ ${d}`, answer: q, op: 'div' };
}

/** Operacions combinades: more than one operation, with the usual order (× and ÷ first, brackets first). */
function mixed(level: Level): Question {
  const q = (text: string, answer: number): Question => ({ text, answer, op: 'mix' });
  if (level === 1) {
    for (;;) {
      const a = rand(2, 12);
      const b = rand(1, 8);
      const c = rand(1, 9);
      if (Math.random() < 0.5) {
        if (a + b - c >= 0 && a + b <= 20) return q(`${a} + ${b} − ${c}`, a + b - c);
      } else if (a - b >= 0 && a - b + c <= 20) return q(`${a} − ${b} + ${c}`, a - b + c);
    }
  }
  const t = (): number => pick(TABLES[2]);
  const forms: (() => Question | null)[] = [
    () => { const a = t(), b = rand(2, 10), c = rand(1, 20); return q(`${a} × ${b} + ${c}`, a * b + c); },
    () => { const a = rand(1, 20), b = t(), c = rand(2, 10); return q(`${a} + ${b} × ${c}`, a + b * c); },
    () => { const a = t(), b = rand(2, 10), c = rand(1, a * b); return q(`${a} × ${b} − ${c}`, a * b - c); },
    () => { const a = rand(1, 6), b = rand(1, 5), c = rand(2, 5); return q(`(${a} + ${b}) × ${c}`, (a + b) * c); },
  ];
  if (level === 3) {
    forms.push(
      () => { const a = t(), b = rand(2, 9), c = t(), d = rand(2, 9); return q(`${a} × ${b} + ${c} × ${d}`, a * b + c * d); },
      () => { const d = t(), r = rand(2, 10), c = rand(1, 30); return q(`${d * r} ÷ ${d} + ${c}`, r + c); },
      () => { const a = rand(8, 20), b = rand(1, a - 2), c = rand(2, 9); return q(`(${a} − ${b}) × ${c}`, (a - b) * c); },
      () => { const a = rand(2, 9), b = rand(2, 9), c = rand(2, 9); return q(`${a} × (${b} + ${c})`, a * (b + c)); },
    );
  }
  for (;;) {
    const res = pick(forms)();
    if (res && res.answer >= 0) return res;
  }
}

export function makeQuestion(ops: Op[], level: Level, carry: Carry, previous?: string): Question {
  for (let i = 0; i < 20; i++) {
    const op = pick(ops);
    const question =
      op === 'add' ? addition(level, carry)
      : op === 'sub' ? subtraction(level, carry)
      : op === 'mul' ? multiplication(level)
      : op === 'div' ? division(level)
      : mixed(level);
    if (question.text !== previous) return question;
  }
  return addition(level, carry);
}
