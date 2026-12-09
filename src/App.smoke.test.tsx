import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from './App'

/**
 * Сквозной сценарий: онбординг → генерация плана → главная → план → техника упражнения →
 * тренировка с отметкой подходов → сохранение → история.
 */
describe('App — сквозной сценарий', () => {
  it('проходит полный путь пользователя', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <App />
      </MemoryRouter>,
    )

    // Онбординг
    expect(await screen.findByText('План тренировок под вас')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Начать/ }))
    for (let step = 1; step <= 7; step++) {
      await user.click(await screen.findByRole('button', { name: /Далее/ }))
    }
    expect(await screen.findByText('Проверьте данные')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Составить план/ }))

    // Главная: план создан
    expect(await screen.findByText('Сегодня')).toBeInTheDocument()
    expect(await screen.findByText('Неделя 1')).toBeInTheDocument()
    expect(screen.getByText(/Тренировок/)).toBeInTheDocument()

    // Вкладка «План» (в DOM две панели навигации: сайдбар для iPad и нижняя вкладка)
    await user.click(screen.getAllByRole('link', { name: 'План' })[0]!)
    expect(await screen.findByRole('heading', { name: 'План' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /нед/i }).length).toBeGreaterThan(0)

    // День плана → страница дня
    await user.click(screen.getAllByRole('button', { name: /Фулбоди|Верх|Низ|Push|Pull|Ноги/ })[0]!)
    expect(await screen.findByText('Упражнения')).toBeInTheDocument()

    // Техника упражнения
    await user.click(screen.getByRole('button', { name: /Начать тренировку/ }))
    const workout = await screen.findByRole('button', { name: 'Завершить тренировку' })
    expect(workout).toBeInTheDocument()
    const detailLinks = await screen.findAllByRole('link', { name: /Жим|Тяга|Присед|Гакк|Поп|Мостик|Подтяг/ })
    await user.click(detailLinks[0]!)
    expect(await screen.findByText('Техника выполнения')).toBeInTheDocument()
    expect(screen.getByText('Ключевые моменты')).toBeInTheDocument()
    expect(screen.getByText('Частые ошибки')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Назад/ }))

    // Отмечаем два подхода в первом упражнении
    expect(await screen.findByRole('button', { name: 'Завершить тренировку' })).toBeInTheDocument()
    const setButtons = await screen.findAllByRole('button', { name: /Отметить подход 1 выполненным/ })
    await user.click(setButtons[0]!)
    await user.click(screen.getAllByRole('button', { name: /Отметить подход 2 выполненным/ })[0]!)
    expect(screen.getByRole('timer')).toBeInTheDocument()

    // Завершаем (подтверждаем в модальном окне)
    await user.click(screen.getByRole('button', { name: 'Завершить тренировку' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Сохранить' }))
    expect(await screen.findByText('Тренировка сохранена')).toBeInTheDocument()

    // История
    await user.click(screen.getByRole('button', { name: /К истории/ }))
    expect(await screen.findByRole('heading', { name: 'История' })).toBeInTheDocument()
    expect(await screen.findByText('Объём по неделям')).toBeInTheDocument()
    expect(screen.getByText(/тренировок/)).toBeInTheDocument()

    // Профиль
    await user.click(screen.getAllByRole('link', { name: 'Профиль' })[0]!)
    expect(await screen.findByText('Параметры программы')).toBeInTheDocument()
    expect(await screen.findByText('Установить FitPlan')).toBeInTheDocument()
    expect(screen.getByText(/не настроена для этой сборки/)).toBeInTheDocument()

    // ИИ-тренер: без настроек Supabase показывает пояснение
    await user.click(screen.getAllByRole('link', { name: 'Тренер' })[0]!)
    expect(await screen.findByRole('heading', { name: 'ИИ-тренер' })).toBeInTheDocument()
    expect(await screen.findByText('ИИ-тренер не подключён в этой сборке')).toBeInTheDocument()
  })

  it('редиректит с онбординга на главную, если профиль уже есть', async () => {
    render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <App />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Сегодня')).toBeInTheDocument()
  })
})
