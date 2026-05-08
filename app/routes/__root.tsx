/// <reference types="vite/client" />
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  ScrollRestoration,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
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
    <RootDocument>
      <LiffProvider liffId={liffId} redirectUrl={redirectUrl}>
        <Outlet />
      </LiffProvider>
    </RootDocument>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="bg-white">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}
