import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Scene } from '@/components/figureRender'
import { frameViewBox, squareViewBox } from '@/components/figureSvg'
import { EXERCISES } from '@/data/exercises'
import { ILLUSTRATIONS, POSES, getIllustration } from '@/data/illustrations'
import { posePoints, type Pose } from './figure'

const STYLE = `<style>
.stroke-foreground{stroke:#0f172a}.fill-foreground{fill:#0f172a}.opacity-40{opacity:.4}
.stroke-primary{stroke:#059669}.fill-primary{fill:#059669}.fill-primary\\/30{fill:rgba(5,150,105,.3)}
.stroke-primary\\/60{stroke:rgba(5,150,105,.6)}.stroke-primary\\/50{stroke:rgba(5,150,105,.5)}.stroke-primary\\/70{stroke:rgba(5,150,105,.7)}
.fill-primary\\/15{fill:rgba(5,150,105,.15)}.stroke-border{stroke:#dfe4ec}.fill-card{fill:#ffffff}
.stroke-muted-foreground{stroke:#6b7280}.stroke-muted-foreground\\/50{stroke:rgba(107,114,128,.5)}
text{font-family:-apple-system,Helvetica,Arial;font-size:13px;fill:#334155}
</style>`

describe('иллюстрации упражнений', () => {
  it('у каждого упражнения есть иллюстрация с существующей позой', () => {
    const missing = EXERCISES.filter((e) => !getIllustration(e.id)).map((e) => e.id)
    expect(missing, 'упражнения без иллюстрации').toEqual([])
    const unknownPoses = Object.values(ILLUSTRATIONS).filter((r) => !POSES[r.pose]).map((r) => r.pose)
    expect(unknownPoses).toEqual([])
  })

  it('все точки поз в разумных пределах и конечности имеют длину', () => {
    const problems: string[] = []
    const d = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
    for (const [key, spec] of Object.entries(POSES)) {
      for (const [phase, pose] of [['start', spec.start], ['end', spec.end]] as const) {
        for (const [x, y] of posePoints(pose)) {
          if (x < -1.4 || x > 1.4) problems.push(`${key}.${phase}: x=${x} вне [-1.4, 1.4]`)
          if (y < 0 || y > 2.6) problems.push(`${key}.${phase}: y=${y} вне [0, 2.6]`)
        }
        // сегменты тела 20–70 см — защита от «сломанных» поз
        const segments: Record<string, [readonly [number, number], readonly [number, number]]> = {
          torso: [pose.neck, pose.hip],
          upperArmF: [pose.shoulderF, pose.elbowF],
          forearmF: [pose.elbowF, pose.handF],
          upperArmB: [pose.shoulderB, pose.elbowB],
          forearmB: [pose.elbowB, pose.handB],
          thighF: [pose.hip, pose.kneeF],
          shinF: [pose.kneeF, pose.footF],
          thighB: [pose.hip, pose.kneeB],
          shinB: [pose.kneeB, pose.footB],
        }
        for (const [name, [a, b]] of Object.entries(segments)) {
          const len = d(a, b)
          // у дальних конечностей допускаем проекционное укорачивание (вид сбоку)
          const min = name.endsWith('B') ? 0.1 : 0.15
          if (len < min || len > 0.75) problems.push(`${key}.${phase} ${name}: ${len.toFixed(2)} м`)
        }
      }
    }
    expect(problems, problems.join('\n')).toEqual([])
  })

  it('SVG рендерится без NaN', () => {
    for (const e of EXERCISES) {
      const ref = getIllustration(e.id)!
      const svg = renderToStaticMarkup(
        <svg viewBox="0 0 260 230">
          <Scene pose={ref.spec.start} overlays={ref.overlays} />
        </svg>,
      )
      expect(svg).not.toMatch(/NaN/)
      expect(svg).toContain('<line')
    }
  })

  it('превью всех иллюстраций (только с PREVIEW_DIR)', () => {
    const dir = process.env.PREVIEW_DIR
    if (!dir) return
    mkdirSync(dir, { recursive: true })
    for (const e of EXERCISES) {
      const ref = getIllustration(e.id)!
      const frame = frameViewBox([ref.spec.start, ref.spec.end], ref.overlays)
      const panel = (pose: Pose) =>
        `<svg x="0" y="0" width="520" height="230" viewBox="${frame}" preserveAspectRatio="xMidYMid meet">${renderToStaticMarkup(<Scene pose={pose} overlays={ref.overlays} />)}</svg>`
      const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 260" width="1040" height="260">` +
        STYLE +
        `<rect width="1040" height="260" fill="#f8fafc"/>` +
        `<text x="10" y="18">${e.name} (${e.id})</text>` +
        `<g transform="translate(0,30)">${panel(ref.spec.start)}</g>` +
        `<g transform="translate(520,30)">${panel(ref.spec.end)}</g>` +
        `<line x1="520" y1="30" x2="520" y2="260" stroke="#cbd5e1"/>` +
        `</svg>`
      writeFileSync(join(dir, `${e.id}.svg`), svg)
      // Миниатюра (как в списках упражнений)
      const thumb =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${squareViewBox(ref.spec.start)}" width="120" height="120">` +
        STYLE +
        `<rect x="-1000" y="-1000" width="3000" height="3000" fill="#d1fae5"/>` +
        renderToStaticMarkup(<Scene pose={ref.spec.start} overlays={ref.overlays} />) +
        `</svg>`
      writeFileSync(join(dir, `_thumb-${e.id}.svg`), thumb)
    }
  })
})
