import type { AppUser, Submission } from "../../types/models";
import { TERRITORIES } from "../../lib/constants";
import { visibleSubmissions } from "../../lib/visibility";
import { monthsEnding, monthlyFilings, summarizeTrends, type TrendSource } from "../../rework/analytics";
import { bucketize } from "../../rework/queue";
import { entriesFor } from "../../rework/submissionList";

export function reviewAreas(me: AppUser): readonly string[] {
  if (me.role === "submitter") return [];
  return me.role === "hr" ? [...new Set(me.territories)] : TERRITORIES;
}

// Viewing your own filing doesn't make you the reviewer for that territory.
// Keep authorized older records reachable after a roster change.
export function territoryProfile(me: AppUser, records: Submission[], name: string, month: string, now: number) {
  if (!name || me.role === "submitter") return null;
  const areas = reviewAreas(me);
  const onRoster = TERRITORIES.some(t => t === name);
  const personal = me.role === "hr" && !areas.includes(name);
  const mine = visibleSubmissions(records, me).filter(s => s.territory === name);
  if (!mine.length && (!onRoster || (personal && me.ownTerritory !== name))) return null;

  const history = entriesFor(mine, me, now).sort((a,b) =>
    (b.activityTime || 0) - (a.activityTime || 0) || a.item.id.localeCompare(b.item.id));
  const byId = new Map(history.map(row => [row.item.id,row]));
  const {review, waiting} = bucketize(mine,me,now);
  const open = [...review,...waiting].map(ticket => byId.get(ticket.item.id)!);
  const resolved = history.filter(row => row.state === "resolved");
  const months = monthsEnding(month,6);
  // Assigned-area receipts include a self-filing, like Monthly reports.
  // A personal-only view never implies anything about overall coverage.
  const monthly = personal ? [] : mine.filter(s => s.type === "monthly_update" && s.reportingMonth <= month);
  const slots = monthlyFilings(monthly,months,name);
  const calendar = months.map(key => ({
    month:key, reports: slots.get(key)?.get(name) ?? [],
  }));
  return {name, areas, onRoster, personal, history, byId, open, resolved, calendar, monthly, month};
}

export type Profile = NonNullable<ReturnType<typeof territoryProfile>>;

export function monthlyTopics(profile: Profile, source: TrendSource) {
  return summarizeTrends(profile.monthly, {end:profile.month, span:6, territory:profile.name, source});
}
