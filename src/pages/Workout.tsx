import { useNavigate, useParams } from 'react-router-dom'
import { EmptyState, Splash } from '@/components/indicators'
import { Button } from '@/components/ui'
import { useActivePlan } from '@/hooks/useAppData'
import { getPlanDay } from '@/lib/plan'
import { WorkoutSession } from './WorkoutSession'

export function Workout() {
  const { dayId = '' } = useParams()
  const { plan, loading } = useActivePlan()
  const navigate = useNavigate()

  if (loading) return <Splash />
  const day = plan ? getPlanDay(plan, dayId) : undefined
  if (!plan || !day) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState title="Тренировка не найдена" action={<Button to="/plan">К плану</Button>} />
      </div>
    )
  }
  return <WorkoutSession day={day} onExit={() => void navigate('/')} />
}
