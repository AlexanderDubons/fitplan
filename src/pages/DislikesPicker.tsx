import { useMemo, useState } from 'react'
import { ChevronRightIcon } from '@/components/Icons'
import { Card } from '@/components/ui'
import { inputClass } from '@/components/forms'
import { EXERCISES } from '@/data/exercises'
import { CATEGORY_LABELS } from '@/lib/labels'

/** Список упражнений, которые пользователь хочет исключить из планов */
export function DislikesPicker({ dislikes, onToggle }: { dislikes: string[]; onToggle: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return EXERCISES.filter((e) => !q || e.name.toLowerCase().includes(q))
  }, [search])

  return (
    <Card className="overflow-hidden">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-muted/60">
        <span className="text-[15px] font-semibold">
          Исключено: {dislikes.length}
          <span className="ml-2 text-xs font-normal text-muted-foreground">не нравятся или недоступны в зале</span>
        </span>
        <ChevronRightIcon width={18} height={18} className={`text-muted-foreground transition-transform ${open ? 'rotate-90' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-border">
          <div className="p-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по названию"
              className={inputClass}
              aria-label="Поиск упражнения"
            />
          </div>
          <ul className="max-h-80 overflow-y-auto border-t border-border">
            {filtered.map((e) => {
              const excluded = dislikes.includes(e.id)
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => onToggle(e.id)}
                    aria-pressed={excluded}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted/60"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs ${excluded ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}
                    >
                      {excluded ? '✓' : ''}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[15px] ${excluded ? 'text-muted-foreground line-through' : 'font-medium'}`}>{e.name}</span>
                      <span className="block text-[11px] text-muted-foreground">{CATEGORY_LABELS[e.category]}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </Card>
  )
}
