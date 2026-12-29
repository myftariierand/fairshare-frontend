// An admin opens /impersonate#ticket=… from the admin panel. The ticket is traded for an access
// token for that user, kept in sessionStorage so it lives in this tab only and never touches the
// refresh cookie that the tab's own (or the admin's) session uses. There's no refresh token, so
// it ends by itself when the access token expires.

const STORAGE_KEY = 'fairshare:impersonation'

export type Impersonation = {
    accessToken: string
    name: string
}

export function getImpersonation(): Impersonation | null {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY)
        return raw ? (JSON.parse(raw) as Impersonation) : null
    } catch {
        return null
    }
}

// Runs before the app renders, so the first profile request already goes out as the user
export async function startImpersonationFromUrl() {
    if (window.location.pathname !== '/impersonate') return

    const ticket = new URLSearchParams(window.location.hash.slice(1)).get(
        'ticket'
    )

    // The ticket is single use, but it still shouldn't sit in the address bar or history
    window.history.replaceState(null, '', '/')

    if (!ticket) return

    try {
        const response = await fetch(
            `${import.meta.env.VITE_API_URL}/auth/impersonate`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ticket })
            }
        )

        if (!response.ok) throw new Error(`Status ${response.status}`)

        const data: { accessToken: string; user: { name: string } } =
            await response.json()

        sessionStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                accessToken: data.accessToken,
                name: data.user.name
            } satisfies Impersonation)
        )
    } catch (error) {
        console.error('Could not start impersonation', error)
        window.alert(
            'That impersonation link has expired. Open it again from the admin panel.'
        )
    }
}

export function endImpersonation() {
    sessionStorage.removeItem(STORAGE_KEY)

    // The admin panel opened this tab, so it can usually be closed. If not, leave the page so
    // nothing of the user's stays on screen.
    window.close()
    window.location.replace('/')
}
