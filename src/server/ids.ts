/** Ids from URLs and forms may become part of a Firestore path only if they look like ours. */
export function assertId(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
}

/** Firebase Auth uids: 1–128 characters, no slashes. */
export function isUid(uid: string): boolean {
  return /^[A-Za-z0-9_-]{1,128}$/.test(uid);
}

/** Waitlist ids are the SHA-256 hex of the email. */
export function isWaitlistId(id: string): boolean {
  return /^[0-9a-f]{64}$/.test(id);
}
