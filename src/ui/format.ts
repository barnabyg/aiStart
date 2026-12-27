export const money = (k: number) => {
  const sign = k < 0 ? "−" : "";
  const n = Math.abs(k);
  return n >= 999.5 ? `${sign}$${(n / 1000).toFixed(2)}M` : `${sign}$${Math.round(n)}k`;
};
export const percent = (x: number) => `${Math.round(x * 100)}%`;
export const score = (x: number) => (x < 0 ? "−" : "") + Math.abs(x).toFixed(1);
export const quarterName = (q: number) => `Q${((q - 1) % 4) + 1} ${2017 + Math.floor((q - 1) / 4)}`;
export const quarters = (n: number) =>
  n === Infinity ? "Profitable" : n >= 20 ? "20+ quarters" : `${n.toFixed(1)} quarters`;
export const people = (n: number, role: string) => `${n} ${role}${n === 1 ? "" : "s"}`;
/** "API", "API and Chat", "API, Chat and GUI coding". */
export const listed = (names: string[]) => names.join(", ").replace(/, ([^,]*)$/, " and $1");

/** Dots, animating the ones used up or refilled since there were `was`. */
export const pips = (n: number, of: number, was = n) =>
  `<span class="pips" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? "on" : ""} ${i >= n && i < was ? "spent" : ""} ${i < n && i >= was ? "filled" : ""}" style="--n:${i}"></i>`).join("")}</span>`;
