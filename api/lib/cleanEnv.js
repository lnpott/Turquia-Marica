/** Normaliza variáveis de ambiente sem expor ou alterar seu conteúdo funcional. */
export function cleanEnv(value) {
  if (typeof value !== 'string') return value
  return value.replace(/^\\uFEFF/, '').trim()
}
