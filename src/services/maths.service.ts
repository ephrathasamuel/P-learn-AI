import { shuffle, type ChoiceQuestion } from '@/services/cards.service';

type Random = () => number;
interface Draft { question: string; answer: string; wrong: string[]; explanation: string; }

const int = (r: Random, min: number, max: number) => min + Math.floor(r() * (max - min + 1));
const signed = (n: number) => (n < 0 ? `− ${-n}` : `+ ${n}`);
const num = (n: number) => String(n).replace('-', '−');
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const fraction = (n: number, d: number) => { const g = gcd(n, d); return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`; };

export const MATHS_TOPICS: { id: string; name: string; make: (r: Random) => Draft }[] = [
  { id: 'equations', name: 'Equations', make: (r) => {
    const a = int(r, 2, 9), x = int(r, 2, 12), b = int(r, 1, 15), c = a * x + b;
    return { question: `If ${a}x + ${b} = ${c}, what is x?`, answer: `${x}`, wrong: [`${x + 1}`, `${x - 1}`, `${x + 3}`, `${x + 5}`], explanation: `${c} − ${b} = ${a * x}, and ${a * x} ÷ ${a} = ${x}.` };
  } },
  { id: 'fractions', name: 'Fractions', make: (r) => {
    const b = int(r, 2, 6), d = b + int(r, 1, 4), a = int(r, 1, b - 1), c = int(r, 1, d - 1), n = a * d + c * b, m = b * d;
    return { question: `What is ${a}/${b} + ${c}/${d}?`, answer: fraction(n, m), wrong: [fraction(a + c, b + d), fraction(n + 1, m), fraction(n + 2, m), fraction(n + 3, m)], explanation: `${a * d}/${m} + ${c * b}/${m} = ${n}/${m}${fraction(n, m) === `${n}/${m}` ? '' : `, which is ${fraction(n, m)}`}.` };
  } },
  { id: 'percentages', name: 'Percentages', make: (r) => {
    const p = 5 * int(r, 1, 15), n = 20 * int(r, 2, 20), v = (p * n) / 100;
    return { question: `What is ${p}% of ${n}?`, answer: `${v}`, wrong: [`${v + 5}`, `${v * 2}`, `${v + 10}`, `${v + 20}`], explanation: `${p} ÷ 100 × ${n} = ${v}.` };
  } },
  { id: 'powers', name: 'Powers', make: (r) => {
    const a = int(r, 2, 7), b = int(r, 2, 7), up = (n: number) => String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
    return { question: `What is x${up(a)} × x${up(b)}?`, answer: `x${up(a + b)}`, wrong: [`x${up(a * b)}`, `2x${up(a + b)}`, `x${up(a + b + 1)}`, `x${up(a + b + 2)}`], explanation: `Add the powers: ${a} + ${b} = ${a + b}.` };
  } },
  { id: 'factorising', name: 'Factorising', make: (r) => {
    const p = int(r, 1, 6), q = p + int(r, 1, 5), f = (m: number, n: number) => `(x ${signed(m)})(x ${signed(n)})`;
    return { question: `Factorise x² + ${p + q}x + ${p * q}.`, answer: f(p, q), wrong: [f(-p, -q), f(p, -q), f(p + 1, q + 1), f(-p, q)], explanation: `${p} + ${q} = ${p + q}, and ${p} × ${q} = ${p * q}.` };
  } },
  { id: 'gradients', name: 'Gradients', make: (r) => {
    const m = int(r, 2, 6) * (r() < 0.5 ? -1 : 1), x1 = int(r, 0, 4), dx = int(r, 1, 4), y1 = int(r, 0, 6), x2 = x1 + dx, y2 = y1 + m * dx;
    return { question: `What is the gradient of the line through (${x1}, ${y1}) and (${x2}, ${num(y2)})?`, answer: num(m), wrong: [num(-m), num(m + 1), num(m - 1), num(m + 2)], explanation: `The change in y is ${num(m * dx)} and the change in x is ${dx}, so ${num(m * dx)} ÷ ${dx} = ${num(m)}.` };
  } },
];

class MathsService {
  makeQuestion(topicId: string, random: Random = Math.random): ChoiceQuestion {
    const topic = MATHS_TOPICS.find(t => t.id === topicId) ?? MATHS_TOPICS[0];
    const { question, answer, wrong, explanation } = topic.make(random);
    const options = shuffle([answer, ...[...new Set(wrong)].filter(w => w !== answer).slice(0, 3)], random);
    return { question, options, correctIndex: options.indexOf(answer), explanation };
  }
  makeSet(topicId: string, count = 5, random: Random = Math.random): ChoiceQuestion[] {
    const out: ChoiceQuestion[] = [];
    for (let tries = 0; out.length < count && tries < 100; tries++) {
      const q = this.makeQuestion(topicId, random);
      if (!out.some(o => o.question === q.question)) out.push(q);
    }
    return out;
  }
}
export const mathsService = new MathsService();
