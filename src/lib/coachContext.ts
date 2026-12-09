import type { CoachContext } from '../../supabase/functions/_shared/coach'
import { getExercise } from '@/data/exercises'
import { LIMITATION_INFO } from '@/data/info'
import { equipmentModeLabel, goalLabel, levelLabel } from '@/lib/labels'
import { logSets, logVolume } from './analysis'
import { formatDate } from './format'
import { getNextDay } from './plan'
import type { Plan, UserProfile, WorkoutLog } from '@/types'

/** Компактный контекст пользователя для ИИ-тренера: профиль, текущая неделя плана, последние тренировки */
export function buildCoachContext(profile: UserProfile, plan: Plan | null, logs: WorkoutLog[], completedDayIds: Set<string>): CoachContext {
  const currentWeek = plan ? (getNextDay(plan, completedDayIds)?.week ?? plan.weeks) : 0
  const days = plan
    ? plan.days
        .filter((d) => d.week === currentWeek)
        .map((day) => ({
          название: day.title,
          фокус: day.focus,
          разгрузка: day.isDeload,
          упражнения: day.exercises.map((e) => {
            const ex = getExercise(e.exerciseId)
            return `${ex?.name ?? e.exerciseId}: ${e.sets}×${e.reps}, RPE ${e.rpe}, отдых ${e.restSec} с`
          }),
        }))
    : []
  return {
    profile: {
      цель: goalLabel(profile.goal),
      опыт: levelLabel(profile.experience),
      инвентарь: equipmentModeLabel(profile.equipmentMode),
      днейВНеделю: profile.daysPerWeek,
      длительностьМин: profile.sessionLength,
      пол: profile.sex === 'male' ? 'мужской' : 'женский',
      возраст: profile.age,
      ограничения: profile.limitations.map((l) => LIMITATION_INFO[l].label),
    },
    plan: plan
      ? { название: plan.splitName, неделя: currentWeek, всегоНедель: plan.weeks, разгрузочнаяНеделя: plan.deloadWeek, дни: days }
      : undefined,
    recentWorkouts: [...logs]
      .slice(-5)
      .reverse()
      .map((l) => ({
        дата: formatDate(l.date),
        тренировка: l.planDayTitle,
        подходы: logSets(l),
        объёмКг: logVolume(l),
        длительностьМин: l.durationMin,
        упражнения: l.exercises.map((e) => `${e.name}: ${e.sets.filter((s) => s.completed).map((s) => `${s.weight}×${s.reps}`).join(', ')}`),
      })),
  }
}
