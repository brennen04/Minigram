export function feedReturnPath(value: unknown): string {
  if (typeof value === 'string' && /^\/users\/[a-z0-9_]{3,30}\/posts\/[1-9]\d{0,15}$/.test(value)) {
    const id = value.slice(value.lastIndexOf('/') + 1)
    if (Number.isSafeInteger(Number(id))) return value
  }
  return '/feed'
}
