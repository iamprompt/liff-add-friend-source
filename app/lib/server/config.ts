import { createServerFn } from '@tanstack/react-start'

export const getConfig = createServerFn().handler(async () => {
  const liffId = process.env.LIFF_ID
  const redirectUrl = process.env.REDIRECT_URL

  if (!liffId) throw new Error('LIFF_ID environment variable is not set')
  if (!redirectUrl) throw new Error('REDIRECT_URL environment variable is not set')

  return { liffId, redirectUrl }
})
