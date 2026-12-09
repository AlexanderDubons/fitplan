import { useNavigate } from 'react-router-dom'
import { ExerciseRow } from '@/components/ExerciseRow'
import { ChevronRightIcon, PlayIcon } from '@/components/Icons'
import { Badge } from '@/components/indicators'
import { Button, Card } from '@/components/ui'
import { pluralize } from '@/lib/format'
import type { PlanDay } from '@/types'

/** Карточка следующей тренировки на главной */
export function NextWorkoutCard({ day }: { day: PlanDay }) {
  const navigate = useNavigate()
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border bg-muted/40 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="primary">
            Неделя {day.week} · Тренировка {day.dayIndex + 1}
          </Badge>
          {day.isDeload && <Badge tone="warning">Разгрузка</Badge>}
        </div>
        <h2 className="mt-2 text-[22px] font-bold leading-tight">{day.title}</h2>
        <div className="mt-0.5 text-sm text-muted-foreground">
          {day.focus} · {day.exercises.length} {pluralize(day.exercises.length, 'упражнение', 'упражнения', 'упражнений')} ·~
          {day.estimatedMinutes} мин
        </div>
      </div>
      <div className="divide-y divide-border">
        {day.exercises.map((e) => (
          <ExerciseRow key={e.exerciseId} item={e} to={`/exercise/${e.exerciseId}`} />
        ))}
      </div>
      <div className="flex gap-3 p-4">
        <Button size="lg" fullWidth onClick={() => void navigate(`/workout/${day.id}`)}>
          <PlayIcon width={18} height={18} /> Начать тренировку
        </Button>
        <Button size="lg" variant="outline" onClick={() => void navigate(`/plan/${day.id}`)} aria-label="Открыть день в плане">
          <ChevronRightIcon width={18} height={18} />
        </Button>
      </div>
    </Card>
  )
}
