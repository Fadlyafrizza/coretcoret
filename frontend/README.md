# CoretYuk Frontend

React 19 + TypeScript + Vite client for the CoretYuk guest multiplayer drawing game.

## Run locally

```bash
bun install
cp .env.example .env.local
bun run dev
```

The API defaults to `http://localhost:8000/api`. Run Laravel's API, queue worker, and Reverb server separately. The Reverb key and host must match the backend configuration; the key is public client configuration, never put `REVERB_APP_SECRET` in this frontend.

## Libraries

- React Router: route boundaries for home, room/lobby, active game, and results.
- TanStack Query: server state, caching, and room refresh after realtime events.
- Axios: shared REST client; automatically adds the stored `X-Player-Token` header.
- Zustand `persist`: guest token and room code in local storage, without user accounts.
- Laravel Echo + `pusher-js`: Reverb-compatible WebSocket subscriptions.
- Zod: runtime validation for Vite environment configuration.

The drawing surface should use the native Canvas API first. Add a canvas package only if undo/redo, pressure-sensitive brush support, or other requirements justify it.

## Source layout

```text
src/
  app/                 providers, root layout, and route tree
  features/
    create/pages/      room creation page
    game/
      api/             drawing, rating, and comment API
      components/      game and judging UI
      pages/           active game page
    home/pages/        home and not-found pages
    results/pages/     leaderboard page
    rooms/
      api/             room API
      components/      join and lobby UI
      hooks/           room realtime subscription
      pages/           room page
    session/           persisted guest session service and store
  shared/
    api/               Axios client and API types
    components/        reusable UI components
    config/            validated environment variables
    hooks/             reusable React hooks and canvas state
    lib/               shared utilities
    realtime/          Echo client and Pusher types
    theme/             theme provider and state
```

Keep API DTOs and query keys owned by their feature. Treat REST as the source of truth; Reverb events invalidate the matching room query so refreshes recover from missed events. The backend currently broadcasts on public `room.{code}` channels for MVP. Do not send the guest session token in an event payload; use authorized presence channels before production.

## API and Realtime

- `VITE_API_BASE_URL`: Laravel API base URL including `/api`.
- `VITE_REVERB_APP_KEY`, `VITE_REVERB_HOST`, `VITE_REVERB_PORT`, `VITE_REVERB_SCHEME`: match the backend's public Reverb client settings.
- The shared API client attaches `X-Player-Token` from the persisted guest session.
- Room events invalidate `['room', roomCode]`; screen-level queries remain responsible for loading data and displaying API errors.

## Checks

```bash
bun run lint
bun run build
```

After a successful create/join request, pass the returned session to `rememberPlayerSession(session)` from `features/session/session.service.ts`. Keep that side effect in the page/use-case layer rather than hiding it inside the shared HTTP client.
