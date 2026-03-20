import { createClient } from '@supabase/supabase-js'

const supabaseUrl  = import.meta.env.VITE_SUPABASE_URL  || ""
const supabaseKey  = import.meta.env.VITE_SUPABASE_ANON_KEY || ""

if (!supabaseUrl || !supabaseKey) {
  console.warn("⚠️ Supabase 환경변수가 설정되지 않았습니다. Vercel > Settings > Environment Variables를 확인하세요.")
}

export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseKey || "placeholder"
)

/* ─────────────────────────────────────────────────────────────
   KV helpers  (replaces window.storage used in Claude artifact)
   Table: kv_store  { key text PK, value jsonb, updated_at timestamptz }
───────────────────────────────────────────────────────────── */

export async function getJson(key) {
  try {
    const { data, error } = await supabase
      .from('kv_store')
      .select('value')
      .eq('key', key)
      .maybeSingle()
    if (error || !data) return null
    return data.value
  } catch {
    return null
  }
}

export async function setJson(key, value) {
  try {
    const { error } = await supabase
      .from('kv_store')
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' })
    return !error
  } catch {
    return false
  }
}

export async function listKeys(prefix) {
  try {
    const { data, error } = await supabase
      .from('kv_store')
      .select('key')
      .like('key', `${prefix}%`)
      .order('updated_at', { ascending: false })
      .limit(30)
    if (error || !data) return []
    return data.map(r => r.key)
  } catch {
    return []
  }
}
