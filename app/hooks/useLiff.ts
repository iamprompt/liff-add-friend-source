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
          if (cancelled) return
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
