import { useNavigate, useParams } from 'react-router-dom'
import { ExerciseRow } from '@/components/ExerciseRow'
import { AlertIcon, PlayIcon } from '@/components/Icons'
import { Badge, EmptyState, Splash } from '@/components/indicators'
import { Button, Card, ScreenHeader, SectionTitle } from '@/components/ui'
import { useActivePlan, useCompletedDayIds, useLogs } from '@/hooks/useAppData'
import { pluralize } from '@/lib/format'
import { getPlanDay } from '@/lib/plan'

export function PlanDayDetail() {
  const { dayId = '' } = useParams()
  const { plan, loading } = useActivePlan()
  const { logs } = useLogs()
  const completed = useCompletedDayIds(logs)
  const navigate = useNavigate()

  if (loading) return <Splash />
  const day = plan ? getPlanDay(plan, dayId) : undefined
  if (!plan || !day) {
    return (
      <div className="animate-in">
        <ScreenHeader title="Тренировка" back />
        <EmptyState title="День не найден" action={<Button to="/plan">К плану</Button>} />
      </div>
    )
  }

  const done = completed.has(day.id)

  return (
    <div className="animate-in">
      <ScreenHeader
        title={day.title}
        subtitle={`Неделя ${day.week} · ${day.focus}`}
        back
        right={done ? <Badge tone="primary">Выполнено</Badge> : undefined}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone="outline">
          {day.exercises.length} {pluralize(day.exercises.length, 'упражнение', 'упражнения', 'упражнений')}
        </Badge>
        <Badge tone="outline">~{day.estimatedMinutes} мин</Badge>
        {day.isDeload && <Badge tone="warning">Разгрузочная неделя</Badge>}
      </div>

      {day.isDeload && (
        <Card className="mb-4 flex gap-3 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          <AlertIcon width={18} height={18} className="mt-0.5 shrink-0 text-warning" />
          <span>Работайте с весом на 30–40 % легче обычного, не до отказа. Цель недели — восстановление.</span>
        </Card>
      )}

      <SectionTitle>Упражнения</SectionTitle>
      <Card className="divide-y divide-border overflow-hidden">
        {day.exercises.map((e) => (
          <ExerciseRow key={e.exerciseId} item={e} to={`/exercise/${e.exerciseId}?from=/plan/${day.id}`} />
        ))}
      </Card>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Нажмите на упражнение, чтобы посмотреть технику, ключевые моменты и видео.
      </p>

      <div className="mt-6 flex gap-3">
        <Button size="lg" fullWidth onClick={() => void navigate(`/workout/${day.id}`)}>
          <PlayIcon width={18} height={18} /> {done ? 'Повторить тренировку' : 'Начать тренировку'}
        </Button>
      </div>
    </div>
  )
}
