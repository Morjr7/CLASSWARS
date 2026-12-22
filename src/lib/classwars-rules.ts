export function publicName(fullName: string, hide = false): string {
  const words = fullName
    .trim()
    .split(/\s+/)
    .filter((w) => !["de", "da", "do", "das", "dos", "e"].includes(w.toLowerCase()))
    .map((w) => w.charAt(0).toLocaleUpperCase("pt-BR") + w.slice(1).toLocaleLowerCase("pt-BR"));
  return words
    .map((w, i) => (i === 0 || (!hide && i === words.length - 1) ? w : `${w.charAt(0)}.`))
    .join(" ");
}
export function validName(value: string) {
  return (
    value.trim().length >= 3 &&
    value.trim().length <= 80 &&
    /^[\p{L} '\u2019-]+$/u.test(value) &&
    value.trim().split(/\s+/).length >= 2
  );
}
export function ageAt(birth: string, now = new Date()) {
  const d = new Date(`${birth}T12:00:00`);
  if (Number.isNaN(d.getTime())) return -1;
  let age = now.getFullYear() - d.getFullYear();
  if (
    now.getMonth() < d.getMonth() ||
    (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())
  )
    age--;
  return age;
}
export function sameAgeBand(a: number, b: number) {
  return a >= 18 === b >= 18;
}
export function teamScore(scores: number[]) {
  if (scores.length < 5) return null;
  const top = [...scores].sort((a, b) => b - a).slice(0, Math.ceil(scores.length / 2));
  return top.reduce((a, b) => a + b, 0) / top.length;
}
export function classKey(
  school: string,
  grade: string,
  letter: string,
  shift: string,
  year: number,
) {
  return [school, grade, letter, shift, year].join(":");
}
export function codePrefix(name: string) {
  return (name.trim().split(/\s+/)[0] ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 10);
}
export const blockedCodes = ["0024", "1488", "6969"];
export function canChangeClass(last: string, now = new Date()) {
  return (
    new Date(last).getFullYear() !== now.getFullYear() ||
    now.getTime() - new Date(last).getTime() >= 30 * 86400000
  );
}

// Níveis e XP: o nível L começa com 50·L·(L−1) XP acumulado
// (NV1 = 0, NV2 = 100, NV3 = 300, NV4 = 600 …). Cada nível pede 100 XP a mais que o anterior.
export function xpForLevel(level: number) {
  const l = Math.max(1, Math.floor(level));
  return 50 * l * (l - 1);
}
export function levelFromXp(xp: number) {
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + Math.max(0, xp) / 12.5)) / 2));
}
export function levelProgress(xp: number) {
  const level = levelFromXp(xp);
  const start = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, current: Math.max(0, xp) - start, needed: next - start };
}

/** "9EF" + "A" → "9º A"; "1EM" + "B" → "1º EM B" */
export function classLabel(grade: string | null | undefined, letter: string | null | undefined) {
  const m = /^(\d)(EF|EM)$/.exec(grade ?? "");
  const base = m ? (m[2] === "EM" ? `${m[1]}º EM` : `${m[1]}º`) : (grade ?? "");
  // "U" = turma única: mostra só a série
  return [base, letter === "U" ? "" : (letter ?? "")].filter(Boolean).join(" ");
}
/** "+5511999999999" → "+55 (11) 99999-9999"; outros países ficam como estão */
export function formatPhone(phone: string | null | undefined) {
  const m = /^\+55(\d{2})(\d{4,5})(\d{4})$/.exec(phone ?? "");
  return m ? `+55 (${m[1]}) ${m[2]}-${m[3]}` : (phone ?? "");
}
