import type { User } from 'firebase/auth'

/** Fire-and-forget security email after a successful sign-in. */
export function notifySignIn(user: User) {
  user
    .getIdToken()
    .then(token =>
      fetch('/api/security/signin-alert', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        // Survive the immediate redirect to /portal (or a tab close)
        // instead of being cancelled with the page.
        keepalive: true,
      }),
    )
    .catch(() => {
      // Alert email must never block sign-in.
    })
}
