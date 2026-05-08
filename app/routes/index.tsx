import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: () => (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-green-500 font-bold">Tailwind works</p>
    </div>
  ),
})
