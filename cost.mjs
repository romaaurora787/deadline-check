// Cost change for a model swap, from prices.json (standard tier, USD per 1M
// tokens, every price confirmed on the vendor's official pricing page).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const PRICES = JSON.parse(readFileSync(fileURLToPath(new URL("./prices.json", import.meta.url)), "utf8"));

// Snapshot IDs share the base model's price.
const price = id => PRICES[id] ?? PRICES[id?.replace(/-\d{4}-\d{2}-\d{2}$/, "")];

// -> {from:{in,out}, to:{in,out}, pctIn, pctOut, source} or null when either price is unknown.
export function costChange(id, replacement) {
  const to = price(replacement?.split(" ")[0]); // replacements can be "gpt-6.2-sol (reasoning.mode: pro, ...)"
  const from = price(id);
  if (!from || !to) return null;
  const pct = (a, b) => Math.round(((b - a) / a) * 1000) / 10;
  return { from: { in: from.in, out: from.out }, to: { in: to.in, out: to.out }, pctIn: pct(from.in, to.in), pctOut: pct(from.out, to.out), source: from.source };
}
