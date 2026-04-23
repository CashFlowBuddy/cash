# Architecture

This document describes how CashFlowBuddy organizes state, folders, and navigation.

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- shadcn/ui (Radix primitives)
- better-auth for authentication
- Socket.IO client for real-time chat

## State Management

The app uses a pragmatic multi-layer approach instead of one global state store.

### 1) Auth Session State (Global, Context-based)

- Global auth state lives in `AuthProvider` (`components/auth-provider.tsx`), which wraps the whole app in root layout.
- `authClient.useSession()` is the single source of truth for the current session and user.
- Exposed values:
  - `session`
  - `user`
  - `isPending`
  - `refetch`
  - `isAdmin`
- Any component can consume this via `useAuth()`.

Why this works:
- Auth data is shared across navbar, profile pages, protected layouts, and role-aware UI.
- No prop drilling needed.

### 2) Page and Component State (Local useState/useEffect)

Most feature state is local to the route/page that owns it:

- Listing browse page: loading, fetched listings, saved-state merge.
- Listing detail page: listing payload, save toggle optimistic state, status updates, edit dialog state.
- Profile pages: form state, loading/error flags, avatar upload progress.
- Admin page: table filters, draft role/status updates, dialog state.

Why this works:
- State remains close to where it is used.
- Easy to reason about and test without a large store.

### 3) Remote Server State (API client + effects)

- API access is centralized in `lib/api.ts`.
- Components call semantic methods (`getListings`, `getSavedListings`, `updateListing`, etc.) in effects or event handlers.
- Request helper in `lib/api.ts` standardizes:
  - JSON headers
  - credentials include
  - error handling from response body

### 4) Real-time Chat State (Socket lifecycle in hook)

- `hooks/use-chat-socket.tsx` encapsulates Socket.IO connection, event subscriptions, and emit helpers.
- Chat room page owns message list and typing state, while the hook owns transport concerns.

## Data Flow Patterns

### Read flow

1. Route component mounts.
2. Local loading state is set.
3. API function fetches data.
4. Data is stored in local state and rendered.
5. Failures trigger toast feedback.

### Write flow

1. User interaction triggers action.
2. Optional optimistic UI update is applied.
3. API mutation runs.
4. On success: keep state and show success toast.
5. On failure: rollback when needed and show error toast.

Example: save and unsave listing on detail page uses optimistic toggling.

## Folder Strategy

The project is a hybrid of route-based and layer-based organization.

## Route-based surface (`app/`)

`app/` follows Next.js App Router conventions:

- Route groups by URL segment (`auth`, `chat`, `profile`, `users`, dynamic `[slug]`, `[id]`).
- Each route owns its page-level orchestration and route-specific layout if needed.

## Layer-based shared modules

- `components/`: reusable UI and domain widgets.
- `components/ui/`: shadcn/ui primitives and wrappers.
- `hooks/`: reusable client hooks (`use-chat-socket`, `use-mobile`, sign-out helper).
- `lib/`: API client, shared types, utility helpers, auth client setup.

### Practical classification

- Feature logic starts at route pages.
- Reusable rendering and interactions are moved into `components`.
- Cross-cutting concerns (auth client, API contract helpers, utility functions) live in `lib`.

This is closest to route-first feature slicing with shared layers.

## Navigation Architecture

Navigation is handled by Next.js App Router primitives:

- Declarative links with `next/link` for standard navigation.
- Imperative redirects with `useRouter()` for action-based flows.
- Server-side guard redirects with `redirect()` in server layouts.

### Top-level navigation

- Global navbar is mounted once in root layout.
- Navbar builds links based on auth state and role (`isAdmin`).
- Search input updates URL query params (`/?search=...`) to drive listing filters.

### Protected route handling

Server layout guards are used for critical access control:

- `app/profile/layout.tsx`: requires authenticated user.
- `app/chat/layout.tsx`: requires authenticated user.
- `app/profile/admin/layout.tsx`: requires authenticated user with `ADMIN` role.

This prevents protected content from rendering server-side for unauthorized users.

### Dynamic routes

- `app/[slug]/page.tsx` for listing detail by listing URL slug.
- `app/chat/[id]/page.tsx` for chat room by room id.
- `app/users/[id]/page.tsx` for public seller profile.

### Navigation behavior highlights

- Unauthenticated save/chat attempts redirect to login.
- Creating a listing redirects to its newly generated slug URL.
- Starting chat from listing redirects to `/chat/{roomId}`.
- Chat mobile view supports back navigation to `/chat`.

## Architectural Strengths

- Clear separation of responsibilities: route orchestration vs shared modules.
- Lightweight state model without over-engineering.
- Centralized API contract access in one file.
- Server-side authorization checks for protected areas.
- Realtime concerns isolated in dedicated hook.

## Known Trade-offs

- No dedicated server-state cache library (for example TanStack Query), so refetching and cache invalidation are manual.
- Some pages duplicate loading and error handling patterns.
- API contracts are manually typed and maintained.

If complexity grows, consider introducing:
- shared query cache layer
- typed API schema generation from OpenAPI
- stricter domain-level feature folders