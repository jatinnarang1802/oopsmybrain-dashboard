export const IST_TIME_ZONE = 'Asia/Kolkata'

export const formatIstDateTime = (value: string | Date) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIME_ZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(value))

export const formatIstTime = (value: string) => {
  const [hour = '0', minute = '0'] = value.split(':')
  const date = new Date()
  date.setHours(Number(hour), Number(minute), 0, 0)

  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}

export const localDateTimeToIso = (value: string) =>
  value ? new Date(value).toISOString() : ''
