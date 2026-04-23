# Routing

CashFlowBuddy uses Next.js App Router with nested layouts and dynamic segments.

## Route Tree

- `/` -> marketplace browse page
- `/[slug]` -> listing detail page (dynamic listing URL slug)
- `/auth/login` -> login page
- `/auth/signup` -> registration page
- `/chat` -> chat landing page with room list shell
- `/chat/[id]` -> chat room page
- `/profile` -> profile details page
- `/profile/my-listings` -> current user listings
- `/profile/new` -> create listing
- `/profile/saved` -> saved listings
- `/profile/admin` -> admin dashboard (role protected)
- `/users/[id]` -> public seller profile page

## Layout Hierarchy

### Root layout

- File: `app/layout.tsx`
- Applies global providers and chrome:
  - Theme provider
  - Auth provider
  - Global navbar
  - Global Sonner toaster

### Auth layout

- File: `app/auth/layout.tsx`
- Visual wrapper for auth pages with animated background and centered auth card.

### Profile layout

- File: `app/profile/layout.tsx`
- Server-side session check via cookie and `authClient.getSession(...)`.
- Redirects unauthenticated users to `/auth/login`.
- Renders profile sidebar plus page content area.

### Admin sub-layout

- File: `app/profile/admin/layout.tsx`
- Server-side guard:
  - unauthenticated -> `/auth/login`
  - authenticated but not admin -> `/profile`

### Chat layout

- File: `app/chat/layout.tsx`
- Server-side session check.
- Redirects unauthenticated users to `/auth/login`.
- Uses split shell (`ChatLayoutShell`) for room list + selected conversation.

### Listing dynamic layout

- File: `app/[slug]/layout.tsx`
- Computes dynamic metadata from backend listing endpoint when possible.
- Returns fallback metadata if backend or listing metadata is unavailable.

## Navigation Behavior

## Primary navigation

Global navbar exposes links based on auth state:

- Always: Home
- Authenticated: Sell (`/profile/new`), Chat (`/chat`)
- Unauthenticated: login/signup actions
- Authenticated menu: profile, saved, my listings, admin (if role is admin), sign out

Search bar in navbar writes query param to home route:

- `/?search={query}`

## Route transitions

- Listing card/detail and seller navigation use `Link` or `router.push`.
- Profile and admin internal links are sidebar-driven.
- Action-driven redirects:
  - Successful login/signup -> home
  - New listing creation -> `/{listing.url}`
  - Start chat on listing -> `/chat/{roomId}`

## Dynamic Segments

### `[slug]`

- URL-driven listing detail page.
- Fetches listing payload by slug/id.
- Includes metadata generation in layout.

### `chat/[id]`

- Room id segment for active conversation.
- Joins Socket.IO room and loads message history.

### `users/[id]`

- Public user id segment for seller profile.

## Access Control Matrix

Public routes:

- `/`
- `/[slug]`
- `/auth/login`
- `/auth/signup`
- `/users/[id]`

Authenticated routes:

- `/chat`
- `/chat/[id]`
- `/profile`
- `/profile/my-listings`
- `/profile/new`
- `/profile/saved`

Admin-only routes:

- `/profile/admin`

## Guard Strategy

Critical route protection is server-side in layouts using `redirect()`, not only client-side checks.

Client-side checks still exist for interaction-level guards, for example:

- Saving a listing redirects to login if user is missing.
- Starting a chat requires authenticated user and non-owner listing.

This dual approach gives both secure route protection and responsive UX messaging.