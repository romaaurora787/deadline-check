// node gen-feeds.mjs — writes feeds/deadlines.{json,rss,ics} from rows.js data.
// Free alerts: subscribe to the RSS or import the ICS into any calendar.
import { mkdirSync, writeFileSync } from "node:fs";
import { rows } from "./rows.js";

const dated = rows.filter(r => r.date != null);
mkdirSync("feeds", { recursive: true });

// JSON: everything we track, sorted soonest-first (rows.js order).
writeFileSync("feeds/deadlines.json", JSON.stringify(
  dated.map(({ cat, who, what, date, days, happens, replacement, source }) => ({ cat, who, what, date, days, happens, replacement, source })),
  null, 2) + "\n");

const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rss = [`<?xml version="1.0" encoding="UTF-8"?>`, `<rss version="2.0"><channel>`,
  `<title>deadline-check</title><link>https://github.com/koopatroopa787/deadline-check</link>`,
  `<description>Upcoming API/model/runtime retirement deadlines</description>`,
  ...dated.map(r => `<item><title>${esc(`${r.date}: ${r.who} ${r.what}`)}</title><link>${esc(r.source)}</link>` +
    `<guid isPermaLink="false">${esc(`${r.cat}|${r.what}|${r.date}`)}</guid>` +
    `<description>${esc(`${r.cat} — ${r.happens}${r.replacement ? `; replacement: ${r.replacement}` : ""}`)}</description></item>`),
  `</channel></rss>`, ""].join("\n");
writeFileSync("feeds/deadlines.rss", rss);

const icsDate = d => d.replaceAll("-", "");
const icsNext = d => new Date(Date.parse(d + "T00:00:00Z") + 864e5).toISOString().slice(0, 10).replaceAll("-", "");
const icsEsc = s => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const fold = s => { const out = []; while (s.length > 73) { out.push(s.slice(0, 73)); s = " " + s.slice(73); } out.push(s); return out.join("\r\n"); };
const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//specfaro//deadline-check//EN", "CALSCALE:GREGORIAN"];
for (const r of dated) {
  ics.push("BEGIN:VEVENT",
    fold(`UID:${icsEsc(`${r.cat}|${r.what}|${r.date}`)}@specfaro`),
    `DTSTART;VALUE=DATE:${icsDate(r.date)}`, `DTEND;VALUE=DATE:${icsNext(r.date)}`,
    fold(`SUMMARY:${icsEsc(`${r.who} ${r.what} — ${r.happens}`)}`),
    fold(`DESCRIPTION:${icsEsc(`${r.cat}${r.replacement ? `; replacement: ${r.replacement}` : ""}. Source: ${r.source}`)}`),
    fold(`URL:${r.source}`), "END:VEVENT");
}
ics.push("END:VCALENDAR", "");
writeFileSync("feeds/deadlines.ics", ics.join("\r\n"));

console.log(`feeds: ${dated.length} deadlines -> feeds/deadlines.{json,rss,ics}`);
