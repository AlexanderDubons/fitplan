import type { Exercise } from '@/types'
import { ExternalLinkIcon, VideoIcon } from './Icons'

/**
 * Видео техники. Если у упражнения задан videoId (YouTube) — встраиваем плеер (nocookie, playsinline для iOS).
 * Иначе — честный плейсхолдер со ссылкой на поиск техники: открывается в Safari (target=_blank),
 * чтобы не покидать PWA.
 */
export function VideoPlayer({ exercise }: { exercise: Exercise }) {
  if (exercise.videoId) {
    return (
      <div className="overflow-hidden rounded-2xl border border-border bg-black">
        <iframe
          className="aspect-video w-full"
          src={`https://www.youtube-nocookie.com/embed/${exercise.videoId}?rel=0&playsinline=1&modestbranding=1`}
          title={`${exercise.name} — техника выполнения`}
          allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    )
  }

  const query = encodeURIComponent(`${exercise.name} техника выполнения`)
  return (
    <a
      href={`https://www.youtube.com/results?search_query=${query}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative block aspect-video w-full overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-muted to-background p-5 no-underline"
    >
      <div className="flex h-full flex-col justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <VideoIcon width={24} height={24} />
        </div>
        <div>
          <div className="text-lg font-bold">Видео с правильной техникой</div>
          <div className="mt-1 text-sm text-muted-foreground">Открыть подборку на YouTube в новом окне</div>
        </div>
      </div>
      <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground group-hover:text-foreground">
        <ExternalLinkIcon width={14} height={14} /> YouTube
      </span>
    </a>
  )
}
