# LIFF Add Friend Flow — TanStack Start on Cloudflare Pages

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a LIFF POC that checks LINE OA friendship status and loops `liff.requestFriendship()` until added, then redirects to a configured URL.

**Architecture:** TanStack Start with full SSR using the `cloudflare-pages` Nitro preset. Config (`LIFF_ID`, `REDIRECT_URL`) is read server-side via `createServerFn` and injected into the React tree via context. All LIFF SDK calls run client-side inside a `useEffect`; the SSR shell always renders a loading spinner.

**Tech Stack:** `@tanstack/react-start`, `@tanstack/react-router`, `@line/liff`, Tailwind CSS v4, Vitest, Cloudflare Pages (Workers SSR), `wrangler`

---

## File Map

| File | Purpose |
|---|---|
| `package.json` | Dependencies and scripts |
| `tsconfig.json` | TypeScript config |
| `app.config.ts` | TanStack Start + Vite + Nitro config |
| `vitest.config.ts` | Vitest test config |
| `wrangler.toml` | Cloudflare Pages local dev config |
| `.env.example` | Environment variable template |
| `.dev.vars` | Wrangler local env vars (gitignored) |
| `app/client.tsx` | Client hydration entry |
| `app/router.tsx` | Router factory + type registration |
| `app/ssr.tsx` | SSR entry |
| `app/styles/app.css` | Tailwind CSS import |
| `app/lib/liff.ts` | LIFF SDK singleton with promise-based init |
| `app/lib/server/config.ts` | `createServerFn` that reads env vars |
| `app/hooks/useLiff.ts` | State machine hook: init → check → request → redirect |
| `app/components/LiffProvider.tsx` | React context providing `liffId` + `redirectUrl` |
| `app/routes/__root.tsx` | Root layout: runs config loader, wraps tree in LiffProvider |
| `app/routes/index.tsx` | Add Friend page: renders state-based UI |
| `app/test/setup.ts` | Vitest setup file |
| `app/hooks/useLiff.test.ts` | Unit tests for useLiff state machine |

---

## Task 1: Initialize project dependencies

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "liff-add-friend",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vinxi dev",
    "build": "vinxi build",
    "start": "vinxi start",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@line/liff": "^2.25.0",
    "@tanstack/react-router": "^1.120.0",
    "@tanstack/react-start": "^1.120.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.0",
    "@tanstack/router-plugin": "^1.120.0",
    "@testing-library/jest-dom": "^6.6.0",
    "@testing-library/react": "^16.3.0",
    "@testing-library/user-event": "^14.6.0",
    "@vitejs/plugin-react": "^4.4.0",
    "tailwindcss": "^4.1.0",
    "typescript": "^5.7.0",
    "vite-tsconfig-paths": "^5.1.0",
    "vitest": "^3.1.0",
    "wrangler": "^3.101.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "paths": {
      "~/*": ["./app/*"]
    }
  },
  "include": ["app/**/*", "app.config.ts", "vitest.config.ts"]
}
```

- [ ] **Step 3: Install dependencies**

```bash
npm install
```

Expected: `node_modules/` created, no peer dependency errors.

- [ ] **Step 4: Commit**

```bash
git add package.json tsconfig.json package-lock.json
git commit -m "chore: initialize project with TanStack Start dependencies"
```

---

## Task 2: Configure TanStack Start application core

**Files:**
- Create: `app.config.ts`
- Create: `app/client.tsx`
- Create: `app/router.tsx`
- Create: `app/ssr.tsx`
- Create: `app/routes/__root.tsx`
- Create: `app/routes/index.tsx`

- [ ] **Step 1: Create `app.config.ts`** (node-server for now; switched to cloudflare-pages in Task 9)

```typescript
import { defineConfig } from '@tanstack/react-start/config'
import viteTsConfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  vite: {
    plugins: [
      viteTsConfigPaths({ projects: ['./tsconfig.json'] }),
    ],
  },
  server: {
    preset: 'node-server',
  },
  tsr: {
    appDirectory: './app',
    routesDirectory: './app/routes',
    generatedRouteTree: './app/routeTree.gen.ts',
  },
})
```

- [ ] **Step 2: Create `app/router.tsx`**

```typescript
import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

export function createRouter() {
  return createTanStackRouter({
    routeTree,
    defaultPreload: 'intent',
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createRouter>
  }
}
```

- [ ] **Step 3: Create `app/client.tsx`**

```typescript
import { StartClient } from '@tanstack/react-start'
import { hydrateRoot } from 'react-dom/client'
import { createRouter } from './router'

const router = createRouter()
hydrateRoot(document, <StartClient router={router} />)
```

- [ ] **Step 4: Create `app/ssr.tsx`**

```typescript
import {
  createStartHandler,
  defaultStreamHandler,
} from '@tanstack/react-start/server'
import { createRouter } from './router'

export default createStartHandler({ createRouter })(defaultStreamHandler)
```

- [ ] **Step 5: Create `app/routes/__root.tsx`** (minimal skeleton — no LIFF yet)

```typescript
import { createRootRoute, Outlet, ScrollRestoration } from '@tanstack/react-router'
import { Meta, Scripts } from '@tanstack/react-start'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'LINE Add Friend' },
    ],
  }),
  component: RootComponent,
})

function RootComponent() {
  return (
    <html lang="en">
      <head>
        <Meta />
      </head>
      <body>
        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}
```

- [ ] **Step 6: Create `app/routes/index.tsx`** (placeholder)

```typescript
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: () => <div>Loading...</div>,
})
```

- [ ] **Step 7: Run dev server to auto-generate `app/routeTree.gen.ts`**

```bash
npm run dev
```

Expected output includes:
```
Server started at http://localhost:3000
```

Open http://localhost:3000 in a browser. You should see "Loading..." text. Stop the server with Ctrl+C.

- [ ] **Step 8: Commit**

```bash
git add app.config.ts app/client.tsx app/router.tsx app/ssr.tsx \
  app/routes/__root.tsx app/routes/index.tsx app/routeTree.gen.ts
git commit -m "feat: scaffold TanStack Start app with root route and index placeholder"
```

---

## Task 3: Set up Tailwind CSS v4

**Files:**
- Create: `app/styles/app.css`
- Modify: `app.config.ts`
- Modify: `app/routes/__root.tsx`

- [ ] **Step 1: Create `app/styles/app.css`**

```css
@import "tailwindcss";
```

- [ ] **Step 2: Update `app.config.ts`** — add Tailwind vite plugin

```typescript
import { defineConfig } from '@tanstack/react-start/config'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  vite: {
    plugins: [
      viteTsConfigPaths({ projects: ['./tsconfig.json'] }),
      tailwindcss(),
    ],
  },
  server: {
    preset: 'node-server',
  },
  tsr: {
    appDirectory: './app',
    routesDirectory: './app/routes',
    generatedRouteTree: './app/routeTree.gen.ts',
  },
})
```

- [ ] **Step 3: Update `app/routes/__root.tsx`** — add stylesheet link

```typescript
import { createRootRoute, Outlet, ScrollRestoration } from '@tanstack/react-router'
import { Meta, Scripts } from '@tanstack/react-start'
import appCss from '../styles/app.css?url'

export const Route = createRootRoute({
  head: () => ({
    links: [{ rel: 'stylesheet', href: appCss }],
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'LINE Add Friend' },
    ],
  }),
  component: RootComponent,
})

function RootComponent() {
  return (
    <html lang="en">
      <head>
        <Meta />
      </head>
      <body className="bg-white">
        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}
```

- [ ] **Step 4: Update `app/routes/index.tsx`** — test Tailwind is working

```typescript
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: () => (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-green-500 font-bold">Tailwind works</p>
    </div>
  ),
})
```

- [ ] **Step 5: Run dev server and verify green text**

```bash
npm run dev
```

Open http://localhost:3000. You should see "Tailwind works" in green. Stop with Ctrl+C.

- [ ] **Step 6: Commit**

```bash
git add app.config.ts app/styles/app.css app/routes/__root.tsx app/routes/index.tsx
git commit -m "feat: add Tailwind CSS v4 via @tailwindcss/vite plugin"
```

---

## Task 4: Server config function

**Files:**
- Create: `.env.example`
- Create: `.env` (gitignored)
- Create: `app/lib/server/config.ts`
- Modify: `app/routes/__root.tsx`
- Modify: `.gitignore`

- [ ] **Step 1: Create `.env.example`**

```
LIFF_ID=
REDIRECT_URL=
```

- [ ] **Step 2: Create `.env`** with placeholder values for local dev

```
LIFF_ID=your-liff-id-here
REDIRECT_URL=https://example.com
```

- [ ] **Step 3: Update `.gitignore`** (create if it doesn't exist)

```
node_modules/
.output/
.vinxi/
.env
.dev.vars
```

- [ ] **Step 4: Create `app/lib/server/config.ts`**

```typescript
import { createServerFn } from '@tanstack/react-start'

export const getConfig = createServerFn().handler(async () => {
  const liffId = process.env.LIFF_ID
  const redirectUrl = process.env.REDIRECT_URL

  if (!liffId) throw new Error('LIFF_ID environment variable is not set')
  if (!redirectUrl) throw new Error('REDIRECT_URL environment variable is not set')

  return { liffId, redirectUrl }
})
```

- [ ] **Step 5: Update `app/routes/__root.tsx`** — call `getConfig()` in loader

```typescript
import { createRootRoute, Outlet, ScrollRestoration } from '@tanstack/react-router'
import { Meta, Scripts } from '@tanstack/react-start'
import appCss from '../styles/app.css?url'
import { getConfig } from '../lib/server/config'

export const Route = createRootRoute({
  head: () => ({
    links: [{ rel: 'stylesheet', href: appCss }],
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'LINE Add Friend' },
    ],
  }),
  loader: async () => await getConfig(),
  component: RootComponent,
})

function RootComponent() {
  const { liffId, redirectUrl } = Route.useLoaderData()
  return (
    <html lang="en">
      <head>
        <Meta />
      </head>
      <body className="bg-white">
        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}
```

- [ ] **Step 6: Verify loader works in dev**

```bash
npm run dev
```

Open http://localhost:3000. Page should still render (no crash). If you see an error about missing env vars, verify `.env` exists with values. Stop with Ctrl+C.

- [ ] **Step 7: Commit**

```bash
git add .env.example .gitignore app/lib/server/config.ts app/routes/__root.tsx
git commit -m "feat: add server config function reading LIFF_ID and REDIRECT_URL from env"
```

---

## Task 5: LIFF singleton

**Files:**
- Create: `app/lib/liff.ts`

- [ ] **Step 1: Create `app/lib/liff.ts`**

```typescript
import liffSdk from '@line/liff'

let initPromise: Promise<void> | null = null

export async function initLiff(liffId: string): Promise<void> {
  if (!initPromise) {
    initPromise = liffSdk.init({ liffId })
  }
  try {
    await initPromise
  } catch (err) {
    initPromise = null
    throw err
  }
}

export function resetLiff(): void {
  initPromise = null
}

export { liffSdk as liff }
```

The promise singleton ensures `liff.init()` is called exactly once even under React StrictMode's double-invocation. On failure, `initPromise` is reset so a retry can attempt init again.

- [ ] **Step 2: Commit**

```bash
git add app/lib/liff.ts
git commit -m "feat: add LIFF SDK singleton with promise-based init guard"
```

---

## Task 6: LiffProvider context

**Files:**
- Create: `app/components/LiffProvider.tsx`
- Modify: `app/routes/__root.tsx`

- [ ] **Step 1: Create `app/components/LiffProvider.tsx`**

```typescript
import { createContext, useContext, type ReactNode } from 'react'

interface LiffConfig {
  liffId: string
  redirectUrl: string
}

const LiffConfigContext = createContext<LiffConfig | null>(null)

interface LiffProviderProps extends LiffConfig {
  children: ReactNode
}

export function LiffProvider({ children, liffId, redirectUrl }: LiffProviderProps) {
  return (
    <LiffConfigContext.Provider value={{ liffId, redirectUrl }}>
      {children}
    </LiffConfigContext.Provider>
  )
}

export function useLiffConfig(): LiffConfig {
  const ctx = useContext(LiffConfigContext)
  if (!ctx) throw new Error('useLiffConfig must be used within LiffProvider')
  return ctx
}
```

- [ ] **Step 2: Update `app/routes/__root.tsx`** — wrap Outlet with LiffProvider

```typescript
import { createRootRoute, Outlet, ScrollRestoration } from '@tanstack/react-router'
import { Meta, Scripts } from '@tanstack/react-start'
import appCss from '../styles/app.css?url'
import { getConfig } from '../lib/server/config'
import { LiffProvider } from '../components/LiffProvider'

export const Route = createRootRoute({
  head: () => ({
    links: [{ rel: 'stylesheet', href: appCss }],
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'LINE Add Friend' },
    ],
  }),
  loader: async () => await getConfig(),
  component: RootComponent,
})

function RootComponent() {
  const { liffId, redirectUrl } = Route.useLoaderData()
  return (
    <html lang="en">
      <head>
        <Meta />
      </head>
      <body className="bg-white">
        <LiffProvider liffId={liffId} redirectUrl={redirectUrl}>
          <Outlet />
        </LiffProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}
```

- [ ] **Step 3: Run dev and verify no regressions**

```bash
npm run dev
```

Open http://localhost:3000. Page renders without errors. Stop with Ctrl+C.

- [ ] **Step 4: Commit**

```bash
git add app/components/LiffProvider.tsx app/routes/__root.tsx
git commit -m "feat: add LiffProvider context passing liffId and redirectUrl to tree"
```

---

## Task 7: useLiff hook — TDD

**Files:**
- Create: `vitest.config.ts`
- Create: `app/test/setup.ts`
- Create: `app/hooks/useLiff.test.ts`
- Create: `app/hooks/useLiff.ts`

- [ ] **Step 1: Create `vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./app/test/setup.ts'],
  },
})
```

- [ ] **Step 2: Create `app/test/setup.ts`**

```typescript
import '@testing-library/jest-dom'
```

- [ ] **Step 3: Write the failing tests in `app/hooks/useLiff.test.ts`**

```typescript
import { renderHook, act, waitFor } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { useLiff } from './useLiff'

const mockLiff = {
  isLoggedIn: vi.fn(),
  login: vi.fn(),
  getFriendship: vi.fn(),
  requestFriendship: vi.fn(),
}

vi.mock('../lib/liff', () => ({
  initLiff: vi.fn().mockResolvedValue(undefined),
  resetLiff: vi.fn(),
  liff: mockLiff,
}))

beforeEach(() => {
  vi.clearAllMocks()
  Object.defineProperty(window, 'location', {
    value: { href: '' },
    writable: true,
  })
})

const LIFF_ID = 'test-liff-id'
const REDIRECT_URL = 'https://example.com/success'

describe('useLiff', () => {
  it('starts in initializing state', () => {
    mockLiff.isLoggedIn.mockReturnValue(true)
    mockLiff.getFriendship.mockResolvedValue({ friendFlag: true })

    const { result } = renderHook(() => useLiff(LIFF_ID, REDIRECT_URL))

    expect(result.current.status).toBe('initializing')
  })

  it('calls liff.login() when not logged in', async () => {
    mockLiff.isLoggedIn.mockReturnValue(false)

    renderHook(() => useLiff(LIFF_ID, REDIRECT_URL))

    await waitFor(() => {
      expect(mockLiff.login).toHaveBeenCalledTimes(1)
    })
  })

  it('transitions to checking when logged in', async () => {
    mockLiff.isLoggedIn.mockReturnValue(true)
    mockLiff.getFriendship.mockResolvedValue({ friendFlag: true })

    const { result } = renderHook(() => useLiff(LIFF_ID, REDIRECT_URL))

    await waitFor(() => {
      expect(result.current.status).toBe('redirecting')
    })
  })

  it('redirects to redirectUrl when already a friend', async () => {
    mockLiff.isLoggedIn.mockReturnValue(true)
    mockLiff.getFriendship.mockResolvedValue({ friendFlag: true })

    renderHook(() => useLiff(LIFF_ID, REDIRECT_URL))

    await waitFor(() => {
      expect(window.location.href).toBe(REDIRECT_URL)
    })
  })

  it('transitions to requesting when not a friend', async () => {
    mockLiff.isLoggedIn.mockReturnValue(true)
    mockLiff.getFriendship.mockResolvedValue({ friendFlag: false })
    mockLiff.requestFriendship.mockResolvedValue(undefined)
    // Second getFriendship call returns true to break the loop
    mockLiff.getFriendship
      .mockResolvedValueOnce({ friendFlag: false })
      .mockResolvedValue({ friendFlag: true })

    const { result } = renderHook(() => useLiff(LIFF_ID, REDIRECT_URL))

    await waitFor(() => {
      expect(mockLiff.requestFriendship).toHaveBeenCalledTimes(1)
    })
  })

  it('loops: calls requestFriendship again if still not a friend after first attempt', async () => {
    mockLiff.isLoggedIn.mockReturnValue(true)
    mockLiff.requestFriendship.mockResolvedValue(undefined)
    mockLiff.getFriendship
      .mockResolvedValueOnce({ friendFlag: false })
      .mockResolvedValueOnce({ friendFlag: false })
      .mockResolvedValue({ friendFlag: true })

    renderHook(() => useLiff(LIFF_ID, REDIRECT_URL))

    await waitFor(() => {
      expect(mockLiff.requestFriendship).toHaveBeenCalledTimes(2)
    })
  })

  it('transitions to error state when initLiff throws', async () => {
    const { initLiff } = await import('../lib/liff')
    vi.mocked(initLiff).mockRejectedValueOnce(new Error('Init failed'))

    const { result } = renderHook(() => useLiff(LIFF_ID, REDIRECT_URL))

    await waitFor(() => {
      expect(result.current.status).toBe('error')
      expect(result.current.error?.message).toBe('Init failed')
    })
  })

  it('transitions to error state when getFriendship throws', async () => {
    mockLiff.isLoggedIn.mockReturnValue(true)
    mockLiff.getFriendship.mockRejectedValue(new Error('Network error'))

    const { result } = renderHook(() => useLiff(LIFF_ID, REDIRECT_URL))

    await waitFor(() => {
      expect(result.current.status).toBe('error')
      expect(result.current.error?.message).toBe('Network error')
    })
  })

  it('retries from initializing state when retry() is called', async () => {
    const { initLiff, resetLiff } = await import('../lib/liff')
    vi.mocked(initLiff)
      .mockRejectedValueOnce(new Error('Transient error'))
      .mockResolvedValue(undefined)
    mockLiff.isLoggedIn.mockReturnValue(true)
    mockLiff.getFriendship.mockResolvedValue({ friendFlag: true })

    const { result } = renderHook(() => useLiff(LIFF_ID, REDIRECT_URL))

    await waitFor(() => expect(result.current.status).toBe('error'))

    act(() => result.current.retry())

    expect(resetLiff).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(result.current.status).toBe('redirecting'))
  })
})
```

- [ ] **Step 4: Run tests to confirm they all fail**

```bash
npm test
```

Expected: multiple failures — `useLiff` does not exist yet.

- [ ] **Step 5: Implement `app/hooks/useLiff.ts`**

```typescript
import { useEffect, useReducer, useCallback, useState } from 'react'
import { initLiff, resetLiff, liff } from '../lib/liff'

type LiffStatus = 'initializing' | 'checking' | 'requesting' | 'redirecting' | 'error'

interface LiffState {
  status: LiffStatus
  error: Error | null
}

type LiffAction =
  | { type: 'CHECKING' }
  | { type: 'REQUESTING' }
  | { type: 'REDIRECTING' }
  | { type: 'ERROR'; error: Error }
  | { type: 'RESET' }

function reducer(state: LiffState, action: LiffAction): LiffState {
  switch (action.type) {
    case 'CHECKING': return { status: 'checking', error: null }
    case 'REQUESTING': return { status: 'requesting', error: null }
    case 'REDIRECTING': return { status: 'redirecting', error: null }
    case 'ERROR': return { status: 'error', error: action.error }
    case 'RESET': return { status: 'initializing', error: null }
  }
}

export function useLiff(liffId: string, redirectUrl: string) {
  const [state, dispatch] = useReducer(reducer, { status: 'initializing', error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function run() {
      try {
        await initLiff(liffId)

        if (!liff.isLoggedIn()) {
          liff.login()
          return
        }

        while (!cancelled) {
          dispatch({ type: 'CHECKING' })
          const { friendFlag } = await liff.getFriendship()
          if (cancelled) return

          if (friendFlag) {
            dispatch({ type: 'REDIRECTING' })
            window.location.href = redirectUrl
            return
          }

          dispatch({ type: 'REQUESTING' })
          await liff.requestFriendship()
        }
      } catch (err) {
        if (!cancelled) {
          dispatch({
            type: 'ERROR',
            error: err instanceof Error ? err : new Error(String(err)),
          })
        }
      }
    }

    run()

    return () => {
      cancelled = true
    }
  }, [liffId, redirectUrl, attempt])

  const retry = useCallback(() => {
    resetLiff()
    dispatch({ type: 'RESET' })
    setAttempt((a) => a + 1)
  }, [])

  return { status: state.status, error: state.error, retry }
}
```

- [ ] **Step 6: Run tests and verify all pass**

```bash
npm test
```

Expected output:
```
✓ app/hooks/useLiff.test.ts (8 tests) 
Test Files  1 passed (1)
Tests  8 passed (8)
```

- [ ] **Step 7: Commit**

```bash
git add vitest.config.ts app/test/setup.ts app/hooks/useLiff.ts app/hooks/useLiff.test.ts
git commit -m "feat: implement useLiff state machine hook with full test coverage"
```

---

## Task 8: Add Friend page

**Files:**
- Modify: `app/routes/index.tsx`

- [ ] **Step 1: Implement `app/routes/index.tsx`** with all UI states

```typescript
import { createFileRoute } from '@tanstack/react-router'
import { useLiffConfig } from '../components/LiffProvider'
import { useLiff } from '../hooks/useLiff'

export const Route = createFileRoute('/')({
  component: AddFriendPage,
})

const STATUS_MESSAGES = {
  initializing: 'Initializing...',
  checking: 'Checking status...',
  requesting: 'Processing...',
  redirecting: 'Redirecting...',
} as const

function Spinner() {
  return (
    <div className="w-10 h-10 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
  )
}

function AddFriendPage() {
  const { liffId, redirectUrl } = useLiffConfig()
  const { status, error, retry } = useLiff(liffId, redirectUrl)

  if (status === 'error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6">
        <p className="text-red-500 text-center text-sm">
          {error?.message ?? 'Something went wrong. Please try again.'}
        </p>
        <button
          onClick={retry}
          className="px-6 py-2 bg-green-500 text-white rounded-full font-medium hover:bg-green-600 transition-colors"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <Spinner />
      <p className="text-gray-500 text-sm">{STATUS_MESSAGES[status]}</p>
    </div>
  )
}
```

- [ ] **Step 2: Run dev server and verify UI renders correctly**

```bash
npm run dev
```

Open http://localhost:3000. You should see a green spinner and a status message. (LIFF will not initialize in a regular browser — this is expected. The spinner UI is the correct SSR/client shell.) Stop with Ctrl+C.

- [ ] **Step 3: Commit**

```bash
git add app/routes/index.tsx
git commit -m "feat: implement Add Friend page with loading, error, and redirect states"
```

---

## Task 9: Cloudflare Pages build configuration

**Files:**
- Modify: `app.config.ts`
- Create: `wrangler.toml`
- Create: `.dev.vars`

- [ ] **Step 1: Update `app.config.ts`** — switch to cloudflare-pages preset

```typescript
import { defineConfig } from '@tanstack/react-start/config'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  vite: {
    plugins: [
      viteTsConfigPaths({ projects: ['./tsconfig.json'] }),
      tailwindcss(),
    ],
  },
  server: {
    preset: 'cloudflare-pages',
  },
  tsr: {
    appDirectory: './app',
    routesDirectory: './app/routes',
    generatedRouteTree: './app/routeTree.gen.ts',
  },
})
```

- [ ] **Step 2: Create `wrangler.toml`**

```toml
name = "liff-add-friend"
compatibility_date = "2024-09-23"
compatibility_flags = ["nodejs_compat"]
pages_build_output_dir = ".output/public"
```

- [ ] **Step 3: Create `.dev.vars`** (gitignored — used by `wrangler pages dev`)

```
LIFF_ID=your-liff-id-here
REDIRECT_URL=https://example.com
```

- [ ] **Step 4: Run build to verify Cloudflare Pages output**

```bash
npm run build
```

Expected: build succeeds and `.output/` directory is created containing:
- `.output/public/` — static assets
- `.output/server/` — Worker entry

If build fails with a Cloudflare-specific error, check that `wrangler` is installed and `compatibility_flags = ["nodejs_compat"]` is in `wrangler.toml`.

- [ ] **Step 5: Test with Wrangler Pages dev (simulates Cloudflare Workers runtime)**

```bash
npx wrangler pages dev .output/public --compatibility-flag=nodejs_compat
```

Expected output:
```
[wrangler:inf] Ready on http://localhost:8788
```

Open http://localhost:8788. You should see the spinner UI. Stop with Ctrl+C.

- [ ] **Step 6: Update `.gitignore`** — add wrangler output dirs

```
node_modules/
.output/
.vinxi/
.env
.dev.vars
.wrangler/
```

- [ ] **Step 7: Commit**

```bash
git add app.config.ts wrangler.toml .gitignore .dev.vars .env.example
git commit -m "feat: configure Cloudflare Pages preset and wrangler for local dev"
```

---

## Deployment Checklist

Before deploying to Cloudflare Pages:

1. Connect the repo in the Cloudflare Pages dashboard (Settings → Connect to Git)
2. Set build command: `npm run build`
3. Set build output directory: `.output/public`
4. Add environment variables in Pages → Settings → Environment variables:
   - `LIFF_ID` = your LINE LIFF app ID
   - `REDIRECT_URL` = post-friendship redirect URL
5. In the LINE Developers Console, add the Cloudflare Pages URL to the LIFF app's **Endpoint URL** and enable **Add Friend option** so `liff.getFriendship()` / `liff.requestFriendship()` are available
6. Test by opening the LIFF URL (`https://liff.line.me/<LIFF_ID>`) inside the LINE app
