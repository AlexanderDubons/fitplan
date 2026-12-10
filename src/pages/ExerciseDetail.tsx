import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { VideoPlayer } from '@/components/VideoPlayer'
import { ExerciseIllustration } from '@/components/ExerciseIllustration'
import { AlertIcon, ArrowLeftIcon, CheckIcon, InfoIcon } from '@/components/Icons'
import { Badge } from '@/components/indicators'
import { Card, SectionTitle } from '@/components/ui'
import { getExercise } from '@/data/exercises'
import { CATEGORY_LABELS, DIFFICULTY_LABELS, MUSCLE_LABELS } from '@/lib/labels'

export function ExerciseDetail() {
  const { exerciseId = '' } = useParams()
  const [params] = useSearchParams()
  const from = params.get('from')
  const navigate = useNavigate()
  const ex = getExercise(exerciseId)

  if (!ex) {
    return (
      <div className="animate-in">
        <div className="pt-4">
          <button type="button" onClick={() => void navigate('/plan')} className="mb-3 -ml-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground">
            <ArrowLeftIcon width={18} height={18} /> К плану
          </button>
          <h1 className="text-[28px] font-bold">Упражнение не найдено</h1>
        </div>
      </div>
    )
  }

  const goBackTo = () => {
    if (from && from.startsWith('/')) void navigate(from)
    else if (window.history.length > 1) window.history.back()
    else void navigate('/plan')
  }

  return (
    <div className="animate-in">
      <button
        type="button"
        onClick={goBackTo}
        className="mb-2 -ml-2 mt-4 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon width={18} height={18} /> Назад
      </button>
      <h1 className="text-[28px] font-bold leading-tight tracking-tight">{ex.name}</h1>
      <div className="mt-2 flex flex-wrap gap-2">
        <Badge tone="outline">{CATEGORY_LABELS[ex.category]}</Badge>
        <Badge tone="outline">{DIFFICULTY_LABELS[ex.difficulty]}</Badge>
        {ex.unilateral && <Badge tone="outline">Одностороннее</Badge>}
      </div>

      <section className="mt-5">
        <SectionTitle>Схема движения</SectionTitle>
        <ExerciseIllustration exerciseId={ex.id} />
      </section>

      <section className="mt-5">
        <SectionTitle>Видео техники</SectionTitle>
        <VideoPlayer exercise={ex} />
      </section>

      <section className="mt-5">
        <SectionTitle>Целевые мышцы</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {ex.primaryMuscles.map((m) => (
            <Badge key={m} tone="primary">
              {MUSCLE_LABELS[m]}
            </Badge>
          ))}
          {ex.secondaryMuscles.map((m) => (
            <Badge key={m} tone="outline">
              {MUSCLE_LABELS[m]}
            </Badge>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <SectionTitle>Техника выполнения</SectionTitle>
        <Card className="divide-y divide-border">
          {ex.instructions.map((s, i) => (
            <div key={s} className="flex gap-3 px-4 py-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {i + 1}
              </span>
              <p className="text-[15px] leading-relaxed">{s}</p>
            </div>
          ))}
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle>Ключевые моменты</SectionTitle>
        <Card className="divide-y divide-border">
          {ex.keyPoints.map((k) => (
            <div key={k} className="flex gap-3 px-4 py-3">
              <CheckIcon width={18} height={18} className="mt-0.5 shrink-0 text-success" />
              <p className="text-[15px] leading-relaxed">{k}</p>
            </div>
          ))}
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle>Частые ошибки</SectionTitle>
        <Card className="divide-y divide-border">
          {ex.commonMistakes.map((m) => (
            <div key={m} className="flex gap-3 px-4 py-3">
              <AlertIcon width={18} height={18} className="mt-0.5 shrink-0 text-danger" />
              <p className="text-[15px] leading-relaxed">{m}</p>
            </div>
          ))}
        </Card>
      </section>

      {(ex.breathing || ex.equipment) && (
        <section className="mt-6">
          <SectionTitle>Детали</SectionTitle>
          <Card className="divide-y divide-border">
            {ex.breathing && (
              <div className="flex gap-3 px-4 py-3">
                <InfoIcon width={18} height={18} className="mt-0.5 shrink-0 text-muted-foreground" />
                <p className="text-[15px] leading-relaxed">
                  <span className="font-semibold">Дыхание:</span> {ex.breathing}
                </p>
              </div>
            )}
            <div className="flex gap-3 px-4 py-3">
              <InfoIcon width={18} height={18} className="mt-0.5 shrink-0 text-muted-foreground" />
              <p className="text-[15px] leading-relaxed">
                <span className="font-semibold">Инвентарь:</span> {ex.equipment}
              </p>
            </div>
          </Card>
        </section>
      )}

      {ex.replacements.length > 0 && (
        <section className="mt-6">
          <SectionTitle>Чем заменить</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {ex.replacements.map((r) => {
              const rep = getExercise(r)
              if (!rep) return null
              const to = from ? `/exercise/${r}?from=${encodeURIComponent(from)}` : `/exercise/${r}`
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => void navigate(to)}
                  className="inline-flex h-10 items-center rounded-full border border-border bg-card px-4 text-sm font-medium text-muted-foreground hover:bg-muted/60"
                >
                  {rep.name}
                </button>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
