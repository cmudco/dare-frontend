# Architecture

The DARE frontend is a static React 18 single-page app. Pages render feature components; a Redux
Toolkit store holds server-backed state; thunks call the backend over REST through a small Axios
layer; and three Socket.IO middlewares stream chat, workflow and assistant events into the same
store. Vite builds it into `dist/`, alongside the docs site from `docs-site/`. For the backend's
view of the same system, see
[dare-backend/docs/explanation/architecture.md](../../../dare-backend/docs/explanation/architecture.md).

## Overview

```mermaid
flowchart TB
    browser["Browser"]

    subgraph frontend["DARE Frontend"]
        router["React Router v7\nRoutes -> Pages -> Feature Components"]
        features["Feature Components\nConversation, WorkflowBuilder, FileManager, Artifacts, Auth, Layout"]
        ui["UI Primitives\nRadix, Tailwind, brand tokens"]
        redux["Redux Toolkit Store\nDomain slices + async thunks"]
        middleware["Socket.IO Middleware\n/chat, /workflow, /assistant"]
        api["API Layer\nbaseRequest over Axios"]
    end

    backend["DARE Backend"]

    browser --> frontend
    router --> features
    features --> ui
    features --> redux
    redux --> api
    redux --> middleware
    api <-->|REST over HTTPS| backend
    middleware <-->|Socket.IO over WSS| backend
```

## Components

| Path                  | Owns                                                                                                             |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `src/routes/`         | `AppRoutes.tsx`, `ProtectedRoute.tsx` and `RouteListener.tsx`                                                    |
| `src/pages/`          | Top-level pages                                                                                                  |
| `src/components/`     | UI by feature (`Conversation/`, `WorkflowBuilder/`, `FileManager/`, `Artifacts/`, …) and `ui/` shadcn primitives |
| `src/frame/`          | What draws visuals, pages, slides and documents inside the locked frame; see [artifacts.md](artifacts.md)        |
| `src/redux/`          | The store, one `<feature>Slice.ts` per domain, `asyncThunks/`, `middleware/`, `types/` and `workflowBuilder/`    |
| `src/api/`            | HTTP calls, one file per domain                                                                                  |
| `src/schemas/`        | Zod schemas for inbound `/workflow` and `/assistant` socket events                                               |
| `src/config/`         | `environment.ts` (typed `VITE_*` config) and `socket.ts` (reconnect policy)                                      |
| `src/themes/`         | One CSS file per theme                                                                                           |
| `src/utils/requests/` | `baseRequest`, the single Axios wrapper                                                                          |

## State management

Redux Toolkit organizes state by domain. Slices sit directly in `src/redux/` as
`<feature>Slice.ts` (for example `conversationSlice.ts`, `fileSlice.ts`, `workflowSlice.ts`,
`billingSlice.ts`, `themeSlice.ts`, `featureFlagsSlice.ts`); `src/redux/slices/socketSlice.ts`
tracks connection state, and `src/redux/workflowBuilder/` holds the canvas state (nodes, edges,
execution, batches). `src/redux/store.ts` registers them all.

- Every slice uses `createSlice`.
- Async operations use `createAsyncThunk`, one file per domain in `src/redux/asyncThunks/`.
- Components use the typed `useAppDispatch` and `useAppSelector` from `src/redux/hooks.ts`.
- Middleware owns the Socket.IO lifecycle: connect, reconnect and dispatch on each event.

## REST requests

```
Component → dispatch(thunk) → src/api/<domain>.ts → baseRequest → axios → Backend
  → thunk fulfilled → slice updates state → component re-renders
```

- **Base URL.** `src/config/environment.ts` reads `VITE_DJANGO_BACKEND_URL`; `src/api/config.ts`
  re-exports it.
- **Auth.** `src/utils/authTokens.ts` owns the session. The refresh token is an HttpOnly cookie the
  backend sets; the access token (15 minutes) lives in that module's memory, so every page load
  starts with a renewal. `localStorage` holds only a random session id, which is no credential.
  `sessionToken()` and `accessToken()` renew a token before it lapses. `baseRequest` in
  `src/utils/requests/index.ts` sends it, and on a `401` renews once and retries, unless the session
  that sent the request has ended or been replaced meanwhile. Raw `fetch` calls use `accessToken()`
  and the three sockets pass `socketAuth`, so every reconnection gets a fresh token.
  Wrap a request that starts a session in `signIn()`. Sign-in, renewal and sign-out share one Web
  Lock across tabs, because each rewrites the cookie. A tab whose session another tab ended or
  replaced reloads. Only a refused renewal ends the session: `tokenExpirationService`, which also
  checks token health every 15 seconds, then shows a "Session Expired" toast and signs out.
  `userLogout` closes the sockets and resets the whole store as soon as it is dispatched (one reset
  in `src/redux/store.ts`, so slices need none of their own), and `baseRequest` drops responses that
  arrive after their session ended. A revocation the backend missed is retried on the next start.
- **Errors.** `getErrorMessage` in `src/utils/errorHandler.ts` turns DRF error shapes into
  user-facing messages.
- **Types.** Response interfaces in `src/redux/types/` define the wire shapes.

## Socket.IO

Three namespaces, three middleware files, one connection lifecycle each. All connect to the
`VITE_DJANGO_BACKEND_URL` origin at path `/socket.io/`, send the JWT in `auth.token`, and try
WebSocket before long polling. `src/config/socket.ts` limits reconnects to two attempts.

| Namespace    | Middleware                     | Used by                                                |
| ------------ | ------------------------------ | ------------------------------------------------------ |
| `/chat`      | `socketMiddleware.ts`          | Streaming completions, artifact emission, message acks |
| `/workflow`  | `workflowSocketMiddleware.ts`  | DAG execution, per-step progress, batch run updates    |
| `/assistant` | `assistantSocketMiddleware.ts` | The Ask DARE platform assistant                        |

Inbound `/workflow` and `/assistant` events are validated with the Zod schemas in
[`src/schemas/workflowSocket.ts`](../../src/schemas/workflowSocket.ts) and
[`src/schemas/assistantSocket.ts`](../../src/schemas/assistantSocket.ts) before they reach Redux.
Schema drift on the backend then surfaces as a typed error instead of a silently broken UI.

The backend's [Socket.IO event reference](../../../dare-backend/docs/reference/socketio-events.md)
has the full contract: payload shapes, directions and error codes.

## Routing

```tsx
<Route path='/login' element={<LoginScreen />} />
<Route path='/workflows/create' element={
  <ProtectedRoute>
    <WorkflowCreatePage />
  </ProtectedRoute>
} />
```

- `ProtectedRoute` redirects to `/login` when there is no signed-in user or the user is inactive,
  and to `/onboarding` when the user has not finished onboarding.
- `RouteListener` (`src/routes/RouteListener.tsx`) runs on every navigation: it clears the user
  error, resets the workflow builder when you leave a workflow edit route, and updates the active
  conversation.

## Styling and theming

- **Tailwind CSS v4** is the utility layer, loaded with `@tailwindcss/vite`. There is no
  `tailwind.config.ts`: brand tokens and the DARE gradient are defined in `src/index.css`
  (`@theme inline`).
- **shadcn/ui** supplies the accessible primitives in `src/components/ui/`, styled with the same
  tokens.
- **Themes.** Each theme is a CSS file in `src/themes/`, imported by `src/index.css`.
  `ThemeProvider` sets `data-theme` on `<body>` and toggles the `dark` class on it for dark mode.
- **Class merging** uses `cn()` from `src/lib/utils.ts` (`clsx` + `tailwind-merge`).

## Build

- **Vite** runs the dev server and the production build. The `@/` alias maps to `src/`.
- `npm run build` runs `tsc -b && vite build`, then builds `docs-site/` (a static Next.js export)
  and copies it into `dist/docs` and `dist/_next`. In development, a small Vite plugin serves
  `docs-site/out` at `/docs`.
- `vite.frame.ts` builds `src/frame/` into `public/frame/<hash>/` before `dev` and before
  every build.
- Vite fingerprints asset names, so production can cache them as immutable (see
  [docs/how-to/deploy.md](../how-to/deploy.md)).
- **Sentry** reports browser errors, traces and session replays (text and inputs masked, media
  blocked) when `VITE_SENTRY_DSN` is set; it is initialized in `src/main.tsx`. It never receives
  Redux state, actions or console output, because they hold chats, files and transcripts. It
  stays off on pages whose address is a credential: the password reset and email confirmation links
  (`CREDENTIAL_PAGES`).

## Further reading

- [docs/explanation/artifacts.md](artifacts.md): how the browser draws what a model makes
- [docs/reference/configuration.md](../reference/configuration.md): Vite environment variables
- [docs/reference/rules.md](../reference/rules.md): coding rules and project conventions
- [.github/CONTRIBUTING.md](../../.github/CONTRIBUTING.md): the PR process
- [dare-backend/docs/reference/socketio-events.md](../../../dare-backend/docs/reference/socketio-events.md):
  the full event contract
