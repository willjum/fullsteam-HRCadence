import type { AppUser, Submission } from "../types/models";

/**
 * Territory-scoped visibility — the backbone.
 * admin/executive → everything; hr → assigned territories + own submissions;
 * submitter → own submissions only.
 *
 * IMPORTANT (rules interplay): firestore.rules enforces this server-side by
 * REJECTING out-of-scope queries, not by filtering them. A bare fetch-all of
 * `submissions` is denied for hr/submitter — the feed (M4) must issue scoped
 * queries: hr → where('territory','in', me.territories) UNION
 * where('submittedBy','==', me.email) (guard: 'in' throws on an empty array);
 * submitter → where('submittedBy','==', me.email). This helper is the
 * defense-in-depth filter on top of those queries.
 */
export function visibleSubmissions(
  all: Submission[],
  me: AppUser | null
): Submission[] {
  if (!me) return [];
  if (me.role === "admin" || me.role === "executive") return all;
  if (me.role === "hr") {
    const scope = new Set(me.territories);
    return all.filter(
      (s) => scope.has(s.territory) || s.submittedBy === me.email
    );
  }
  return all.filter((s) => s.submittedBy === me.email);
}

/** Can this user change status / add notes on this submission? */
export function canAct(me: AppUser | null, s: Submission): boolean {
  if (!me) return false;
  if (me.role === "admin" || me.role === "executive") return true;
  if (me.role === "hr") return me.territories.includes(s.territory);
  return false;
}

/** Only admins manage users. */
export function canManageUsers(me: AppUser | null): boolean {
  return me?.role === "admin";
}
