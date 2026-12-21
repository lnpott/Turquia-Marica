import { supabase } from '../lib/supabase'

/**
 * Busca todas as categorias ativas ordenadas por display_order.
 */
export async function getActiveCategories() {
  if (!supabase) return { data: null, error: new Error('Supabase client não configurado') }
  return await supabase
    .from('categories')
    .select('*')
    .eq('status', 'active')
    .order('display_order', { ascending: true })
}

/**
 * Busca todos os produtos ativos com opcionais opcionais associados.
 */
export async function getActiveProducts() {
  if (!supabase) return { data: null, error: new Error('Supabase client não configurado') }
  return await supabase
    .from('products')
    .select('*, product_option_groups(*, product_options(*))')
    .eq('status', 'active')
    .order('display_order', { ascending: true })
}

/**
 * Busca as zonas de entrega ativas baseadas em raio km.
 */
export async function getDeliveryZones() {
  if (!supabase) return { data: null, error: new Error('Supabase client não configurado') }
  return await supabase
    .from('delivery_zones')
    .select('*')
    .eq('active', true)
    .order('max_radius_km', { ascending: true })
}

/**
 * Faixas de CEP por zona (quando cadastradas no admin).
 * Se a tabela ainda não existir no remoto, retorna lista vazia sem quebrar a vitrine.
 */
export async function getCepRanges() {
  if (!supabase) return { data: [], error: null }
  const result = await supabase
    .from('delivery_zone_cep_ranges')
    .select('*')
    .order('cep_start', { ascending: true })
  if (result.error) return { data: [], error: null }
  return result
}
