// Короткий сигнал конца отдыха через Web Audio (создаётся после действия пользователя — требование iOS)

type AudioContextCtor = typeof AudioContext

let ctx: AudioContext | null = null

/** Вызывать в обработчике касания (отметка подхода), чтобы «разбудить» аудио на iOS */
export function unlockAudio(): void {
  if (typeof window === 'undefined') return
  if (!ctx) {
    const AC = (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext)
    if (!AC) return
    try {
      ctx = new AC()
    } catch {
      ctx = null
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume()
}

export function beep(times = 2): void {
  if (!ctx) return
  const t0 = ctx.currentTime
  for (let i = 0; i < times; i++) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    osc.connect(gain)
    gain.connect(ctx.destination)
    const start = t0 + i * 0.22
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18)
    osc.start(start)
    osc.stop(start + 0.2)
  }
}

export function vibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate(pattern)
  } catch {
    // не поддерживается — игнорируем
  }
}
