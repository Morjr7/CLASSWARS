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
