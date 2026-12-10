// One-time user seed. Run from repo root on YOUR machine (not the sandbox):
//   node scripts/seed-users.mjs
// IMPORTANT: run BEFORE deploying the strict firestore.rules — this uses the
// client SDK unauthenticated, which only works while the init rules are open.
// After rules deploy, manage users through the Users tab instead.

import { readFileSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc } from "firebase/firestore";

// Read .env.local (Node doesn't load Vite env files)
const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => l.split("=", 2).map((s) => s.trim()))
);

const app = initializeApp({
  apiKey: env.VITE_FB_API_KEY,
  authDomain: env.VITE_FB_AUTH_DOMAIN,
  projectId: env.VITE_FB_PROJECT_ID,
  appId: env.VITE_FB_APP_ID,
});
const db = getFirestore(app);

const FSS = "fullsteamstaffing.com";

/** @type {Array<{email:string, displayName:string, role:string, territories?:string[], ownTerritory?:string}>} */
const USERS = [
  // ── Admins ──────────────────────────────────────────────────────────────
  { email: `cmartinez@${FSS}`, displayName: "Carmen Martinez", role: "admin" },
  { email: `wramirez@${FSS}`, displayName: "Will Ramirez", role: "admin" },
  { email: `jvaldez@${FSS}`, displayName: "Jennifer Valdez-Frantz", role: "admin" },
  { email: `brenda.pelayo@${FSS}`, displayName: "Brenda Pelayo", role: "admin" },
  { email: `lrodriguez@${FSS}`, displayName: "Laz Rodriguez", role: "admin" },

  // ── Executives (see all; notes + status; no user management) ────────────
  { email: `khealey@${FSS}`, displayName: "Ken Healey", role: "executive" },
  { email: `mramirez@${FSS}`, displayName: "Michelle Ramirez", role: "executive" },

  // ── HR reviewers (assigned territories) ─────────────────────────────────
  {
    email: `mrodriguez@${FSS}`,
    displayName: "Miguel Rodriguez",
    role: "hr",
    territories: ["Amanda Calvert", "Areli Guerrero", "Juan Brand", "Nicole Olmos"],
  },
  {
    email: `iflores@${FSS}`,
    displayName: "Ida Flores",
    role: "hr",
    territories: [
      "Adrianna Zepeda", "Daisy Pena", "Gloria Arce", "Maria Apolonio",
      "Maria Zarco", "Gloristela Morales-Juarez", "Sasha Daing",
    ],
  },
  {
    email: `murive@${FSS}`,
    displayName: "Micha Urive",
    role: "hr",
    territories: [
      "Adrianna Zepeda", "Daisy Pena", "Gloria Arce", "Maria Apolonio",
      "Maria Zarco", "Gloristela Morales-Juarez",
    ],
  },
  {
    email: `mzarco@${FSS}`,
    displayName: "Maria Zarco",
    role: "hr",
    territories: ["Mayra Aguilar"],
    ownTerritory: "Maria Zarco", // she also submits for her own territory
  },

  // ── Submitters (area managers — own submissions only) ───────────────────
  { email: "acalvert@jolietstaffing.biz", displayName: "Amanda Calvert", role: "submitter", ownTerritory: "Amanda Calvert" },
  { email: "aguerrero@atrainstaffing.com", displayName: "Areli Guerrero", role: "submitter", ownTerritory: "Areli Guerrero" },
  { email: `azepeda@${FSS}`, displayName: "Adrianna Zepeda", role: "submitter", ownTerritory: "Adrianna Zepeda" },
  { email: `dpena@${FSS}`, displayName: "Daisy Pena", role: "submitter", ownTerritory: "Daisy Pena" },
  { email: `garce@${FSS}`, displayName: "Gloria Arce", role: "submitter", ownTerritory: "Gloria Arce" },
  { email: "jbrand@lonestarstaffing.biz", displayName: "Juan Brand", role: "submitter", ownTerritory: "Juan Brand" },
  { email: `mapolonio@${FSS}`, displayName: "Maria Apolonio", role: "submitter", ownTerritory: "Maria Apolonio" },
  { email: `maguilar@${FSS}`, displayName: "Mayra Aguilar", role: "submitter", ownTerritory: "Mayra Aguilar" },
  { email: `nolmos@${FSS}`, displayName: "Nicole Olmos", role: "submitter", ownTerritory: "Nicole Olmos" },
  { email: `gjuarez@${FSS}`, displayName: "Gloristela Morales-Juarez", role: "submitter", ownTerritory: "Gloristela Morales-Juarez" },
  { email: `sdaing@${FSS}`, displayName: "Sasha Daing", role: "submitter", ownTerritory: "Sasha Daing" },
];

for (const u of USERS) {
  const { email, ...data } = u;
  await setDoc(doc(db, "users", email.toLowerCase()), {
    displayName: data.displayName,
    role: data.role,
    territories: data.territories ?? [],
    ...(data.ownTerritory ? { ownTerritory: data.ownTerritory } : {}),
    active: true,
  });
  console.log(`✓ ${data.role.padEnd(9)} ${email}`);
}

console.log(`\nSeeded ${USERS.length} users into project "${env.VITE_FB_PROJECT_ID}".`);
process.exit(0);
