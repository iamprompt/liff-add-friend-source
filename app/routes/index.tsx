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
