# API Contracts

This document captures the frontend-consumed backend contract based on the current API client in `lib/api.ts`.

Base path used by frontend requests:

- REST base: `/api`
- Auth base path: `/api/auth` (better-auth client)
- Socket endpoint: `NEXT_PUBLIC_API_URL` or fallback `http://localhost:3000`

## Authentication

Auth flows are driven by better-auth client methods, not direct fetch calls in app code.

- Email sign in: `authClient.signIn.email(...)`
- Email sign up: `authClient.signUp.email(...)`
- Social sign in: `authClient.signIn.social({ provider: "github" })`
- Session fetch: `authClient.useSession()` and server-side `authClient.getSession(...)`

Expected session user additional field:

- `role: "USER" | "ADMIN"`

## REST Endpoints

## Listings

### GET /api/listings

Query params:
- `category` optional string
- `search` optional string

Response:
- `200 OK` -> `Listing[]`

### GET /api/listings/{idOrSlug}

Response:
- `200 OK` -> `Listing`

### POST /api/listings

Body:

```json
{
  "title": "string",
  "description": "string",
  "category": "string",
  "price": 0
}
```

Response:
- `201/200` -> `Listing`

### PATCH /api/listings/{listingId}

Body is partial and context dependent, examples:

```json
{ "status": "SOLD" }
```

or

```json
{
  "title": "Updated title",
  "description": "Updated",
  "price": 10000
}
```

Response:
- `200 OK` -> `Listing`

### DELETE /api/listings/{listingId}

Response:
- `200 OK` -> deleted `Listing` (frontend expects payload)

### POST /api/listings/{listingId}/save

Response:
- success status, JSON payload currently not consumed by frontend

### DELETE /api/listings/{listingId}/save

Response:
- success status, JSON payload currently not consumed by frontend

### GET /api/listings/saved

Response:
- `200 OK` -> `Listing[]`

### GET /api/listings/my

Response:
- `200 OK` -> `Listing[]`

### GET /api/listings/admin

Query params:
- `status` optional string

Response:
- `200 OK` -> `Listing[]`

## Pictures

### POST /api/pictures

Multipart form data fields:
- `file`: binary image
- `listingId`: string

Response:
- `200 OK` -> `Picture`

### DELETE /api/pictures/{pictureId}

Response:
- `200 OK` -> `Picture`

## Users

### GET /api/users/me

Response:
- `200 OK` -> `User`

### GET /api/users

Response:
- `200 OK` -> `User[]`

### GET /api/users/{id}

Response:
- `200 OK` -> `PublicSeller`

### PATCH /api/users/{id}

Body:

```json
{ "name": "string" }
```

Response:
- `200 OK` -> `User`

### POST /api/users/{id}/avatar

Multipart form data:
- `file`: binary image

Response:
- `200 OK` -> `User`

### PATCH /api/users/admin/{userId}

Body:

```json
{ "role": "USER" }
```

or

```json
{ "role": "ADMIN" }
```

Response:
- `200 OK` -> `User`

### DELETE /api/users/admin/{userId}

Response:
- `200 OK` -> `User` (frontend expects payload)

## Chat Rooms

### POST /api/chat-rooms

Body:

```json
{ "listingId": "string" }
```

Response:

```json
{
  "room": { "id": "string" },
  "existed": true
}
```

### GET /api/chat-rooms

Response:
- `200 OK` -> `ChatRoom[]`

### GET /api/chat-rooms/{chatRoomId}/messages

Response:
- `200 OK` -> `Message[]`

## WebSocket Contract (Socket.IO)

Client emits:
- `joinRoom` with `{ chatRoomId }`
- `leaveRoom` with `{ chatRoomId }`
- `sendMessage` with `{ chatRoomId, content }`
- `typing` with `{ chatRoomId, isTyping }`

Client listens:
- `messageHistory` -> `Message[]`
- `newMessage` -> `Message`
- `userTyping` -> `{ userId, userName, isTyping }`
- `error` -> string or `{ message?: string }`

## Shared DTO Shapes

The frontend uses shared TypeScript interfaces from `lib/types.ts`.

Core entities:
- `User`
- `PublicSeller`
- `Listing`
- `Picture`
- `ChatRoom`
- `Message`

## Error Contract

API helper behavior:

- Non-2xx response tries to parse JSON body and read `message`.
- If absent, fallback error message is `Request failed: {status}`.
- `204` responses are treated as `undefined`.

Backend recommendation:

Use consistent error payloads:

```json
{ "message": "Human readable error message" }
```

## Suggested OpenAPI Direction

If you want machine-readable and auto-generated docs:

1. Define OpenAPI schema in backend for all endpoints above.
2. Publish at `/api/docs` via Swagger UI.
3. Generate frontend types from OpenAPI to avoid drift from `lib/types.ts`.

Optional starter path:
- OpenAPI 3.1 + Swagger UI + codegen for TS models and clients.