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
