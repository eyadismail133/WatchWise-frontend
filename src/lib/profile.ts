/**
 * Profile address for a user: their username, or `user-<id>` for people who
 * haven't picked one yet (usernames can't contain "-", so these never clash).
 * The backend resolves both forms.
 */
export function profileHandle(user: { id: number; username?: string | null }): string {
  return user.username || `user-${user.id}`;
}

export function profilePath(user: { id: number; username?: string | null }): string {
  return `/u/${profileHandle(user)}`;
}
