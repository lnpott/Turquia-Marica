/**
 * Distância em km. A taxa não mora aqui: sem zona vinda do banco, não há preço.
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export function sortDeliveryZones(zones = []) {
  return [...zones].sort((a, b) => Number(a.max_radius_km) - Number(b.max_radius_km))
}

/** Normaliza CEP brasileiro para 8 dígitos ou null. */
export function normalizeCep(value) {
  if (value == null) return null
  const digits = String(value).replace(/\D/g, '')
  return digits.length === 8 ? digits : null
}

export function formatCep(value) {
  const digits = normalizeCep(value)
  if (!digits) return ''
  return `${digits.slice(0, 5)}-${digits.slice(5)}`
}

/**
 * Resolve zona por faixa de CEP. Se não houver faixas, retorna null (use zoneId manual).
 * `cepRanges`: [{ zone_id, cep_start, cep_end }]
 */
export function matchZoneByCep(cep, zones = [], cepRanges = []) {
  const digits = normalizeCep(cep)
  if (!digits || !Array.isArray(cepRanges) || cepRanges.length === 0) return null
  const hits = cepRanges
    .filter((r) => {
      const start = String(r.cep_start || '').replace(/\D/g, '')
      const end = String(r.cep_end || '').replace(/\D/g, '')
      return start.length === 8 && end.length === 8 && digits >= start && digits <= end
    })
    .map((r) => zones.find((z) => z.id === r.zone_id && z.active !== false))
    .filter(Boolean)
  if (hits.length === 0) return null
  hits.sort((a, b) => Number(a.fee_cents) - Number(b.fee_cents) || Number(a.max_radius_km) - Number(b.max_radius_km))
  const zone = hits[0]
  return {
    zoneId: zone.id,
    feeCents: zone.fee_cents,
    description: zone.description,
    maxRadiusKm: Number(zone.max_radius_km),
  }
}

/**
 * `selector` é o id da zona ou uma distância em km.
 * Lista vazia nunca inventa taxa.
 */
export function matchDeliveryZone(selector, zones = []) {
  if (!zones || zones.length === 0 || selector == null || selector === '') return null

  if (typeof selector === 'string') {
    const zone = zones.find((entry) => entry.id === selector && entry.active !== false)
    if (!zone) return null
    return {
      zoneId: zone.id,
      feeCents: zone.fee_cents,
      description: zone.description,
      maxRadiusKm: Number(zone.max_radius_km),
    }
  }

  const distanceKm = Number(selector)
  if (!Number.isFinite(distanceKm) || distanceKm < 0) return null

  const sortedZones = sortDeliveryZones(zones.filter((zone) => zone.active !== false))
  for (const zone of sortedZones) {
    if (distanceKm <= Number(zone.max_radius_km)) {
      return {
        zoneId: zone.id,
        feeCents: zone.fee_cents,
        description: zone.description,
        maxRadiusKm: Number(zone.max_radius_km),
      }
    }
  }

  return null
}
