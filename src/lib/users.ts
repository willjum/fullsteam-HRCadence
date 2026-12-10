import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import type { AppUser } from "../types/models";

/** Live list of all users (admin-only per firestore.rules). */
export function useUsers() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return onSnapshot(
      collection(db, "users"),
      (snap) => {
        const list = snap.docs.map(
          (d) => ({ ...d.data(), email: d.id } as AppUser)
        );
        list.sort((a, b) => a.displayName.localeCompare(b.displayName));
        setUsers(list);
        setLoading(false);
      },
      (e) => {
        setError(e.message);
        setLoading(false);
      }
    );
  }, []);

  return { users, loading, error };
}

export async function upsertUser(u: AppUser) {
  const { email, ...data } = u;
  await setDoc(doc(db, "users", email.toLowerCase()), data, { merge: true });
}

export async function updateUser(email: string, patch: Partial<AppUser>) {
  await updateDoc(doc(db, "users", email.toLowerCase()), patch);
}

export async function removeUser(email: string) {
  await deleteDoc(doc(db, "users", email.toLowerCase()));
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}
