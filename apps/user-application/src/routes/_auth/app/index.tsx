import { createFileRoute, Link } from '@tanstack/react-router'
import { ConvexRealtimeDemo } from '@/demo'

export const Route = createFileRoute('/_auth/app/')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div>
      <p>Bienvenue dans votre espace.</p>
      <Link to="/app/billing" className="text-sm underline">
        Gérer mon abonnement
      </Link>
      <ConvexRealtimeDemo />
    </div>
  )
}
