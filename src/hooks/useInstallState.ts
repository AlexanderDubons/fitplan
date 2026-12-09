import { useEffect, useState } from 'react'

type StandaloneNavigator = Navigator & { standalone?: boolean }

/** Определяет, запущено ли приложение с экрана «Домой» (standalone) и является ли устройство iOS */
export function useInstallState(): { standalone: boolean; ios: boolean } {
  const [standalone, setStandalone] = useState(false)
  const [ios, setIos] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)')
    const nav = navigator as StandaloneNavigator
    const update = () => setStandalone(mq.matches || nav.standalone === true)
    update()
    mq.addEventListener('change', update)
    const isIOS =
      /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      // iPad на iPadOS представляется как Mac с сенсорным экраном
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    setIos(isIOS)
    return () => mq.removeEventListener('change', update)
  }, [])

  return { standalone, ios }
}
