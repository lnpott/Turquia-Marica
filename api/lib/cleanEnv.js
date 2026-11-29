/** Normaliza variáveis de ambiente removendo BOM inicial e espaços periféricos. */
export function cleanEnv(value) {
  if (typeof value !== 'string') return value
  return value.replace(/^\uFEFF/, '').trim()
}
