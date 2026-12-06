// Janelas de entrega. Horário da loja: segunda a sábado 7h–20h, domingo 7h–12h.
const TIME_ZONE = 'America/Sao_Paulo'
const DAYS_AHEAD = 4
const MIN_LEAD_MINUTES = 90
export const SLOT_CAPACITY = 20

const WEEKDAY_WINDOWS: [number, number][] = [[8, 10], [10, 12], [14, 16], [16, 18], [18, 20]]
const SUNDAY_WINDOWS: [number, number][] = [[8, 10], [10, 12]]
const WEEKDAY_NAMES = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export interface DeliveryWindow {
  id: string
  label: string
  available: boolean
}

export interface DeliveryDay {
  date: string
  label: string
  windows: DeliveryWindow[]
}

const pad = (n: number) => String(n).padStart(2, '0')

export function localNow(now: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find(p => p.type === type)!.value)
  return { year: get('year'), month: get('month'), day: get('day'), minutes: get('hour') * 60 + get('minute') }
}

export const slotKey = (date: string, label: string) => `${date}|${label}`

// counts: quantos pedidos ativos já existem em cada janela (chave de slotKey).
export function buildSlots(now: Date, counts: Map<string, number> = new Map()): DeliveryDay[] {
  const local = localNow(now)
  const days: DeliveryDay[] = []

  for (let offset = 0; offset < DAYS_AHEAD; offset++) {
    const d = new Date(Date.UTC(local.year, local.month - 1, local.day + offset))
    const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
    const weekday = d.getUTCDay()
    const base = weekday === 0 ? SUNDAY_WINDOWS : WEEKDAY_WINDOWS

    const windows = base.map(([start, end]) => {
      const label = `${start}h às ${end}h`
      const onTime = offset > 0 || local.minutes + MIN_LEAD_MINUTES <= start * 60
      const hasRoom = (counts.get(slotKey(date, label)) ?? 0) < SLOT_CAPACITY
      return { id: `${pad(start)}-${pad(end)}`, label, available: onTime && hasRoom }
    })

    const label =
      offset === 0 ? 'Hoje'
      : offset === 1 ? 'Amanhã'
      : `${WEEKDAY_NAMES[weekday]}, ${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}`

    days.push({ date, label, windows })
  }
  return days
}

export function findWindow(days: DeliveryDay[], date: string, windowId: string): DeliveryWindow | null {
  return days.find(d => d.date === date)?.windows.find(w => w.id === windowId) ?? null
}
