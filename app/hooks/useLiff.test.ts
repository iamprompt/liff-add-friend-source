import { renderHook, act, waitFor } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { useLiff } from './useLiff'

const mockLiff = vi.hoisted(() => ({
  isLoggedIn: vi.fn(),
  login: vi.fn(),
  getFriendship: vi.fn(),
  requestFriendship: vi.fn(),
}))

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

  it('transitions to redirecting when logged in and already a friend', async () => {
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
    mockLiff.requestFriendship.mockResolvedValue(undefined)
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

  it('transitions to error state when requestFriendship throws', async () => {
    mockLiff.isLoggedIn.mockReturnValue(true)
    mockLiff.getFriendship.mockResolvedValue({ friendFlag: false })
    mockLiff.requestFriendship.mockRejectedValue(new Error('Friendship request failed'))

    const { result } = renderHook(() => useLiff(LIFF_ID, REDIRECT_URL))

    await waitFor(() => {
      expect(result.current.status).toBe('error')
      expect(result.current.error?.message).toBe('Friendship request failed')
    })
  })
})
