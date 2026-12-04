/**
 * Adaptador universal Supabase self-hosted + SSO (`tess-sso-auth`) para `tess_instagram`.
 * Envios externos Meta/Instagram DM bloqueados em homologação.
 */
import type { Session, User } from '@supabase/supabase-js'
import { supabase, esquema } from '@/lib/supabaseClient'

interface JsonbRow {
  id: string
  data: Record<string, unknown> | null
  created?: string
  updated?: string
}
function unpack<T>(row: JsonbRow): T {
  return { ...(row.data ?? {}), id: row.id, created: row.created, updated: row.updated } as T
}
function toModel(u: User | null | undefined) {
  if (!u) return null
  const email = (u.email || '').toLowerCase()
  return {
    id: u.id,
    email: u.email || '',
    name: (typeof u.user_metadata?.name === 'string' && u.user_metadata.name) || u.email || '',
    role: email.endsWith('@tesscontabilidade.com.br') ? 'admin' : 'member',
    verified: true,
    created: u.created_at || new Date().toISOString(),
    updated: u.updated_at || new Date().toISOString(),
  }
}
function sortItems<T>(rows: T[], sortSpec?: string): T[] {
  if (!sortSpec) return rows
  const fields = sortSpec
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (!fields.length) return rows
  return [...rows].sort((a, b) => {
    for (const raw of fields) {
      const desc = raw.startsWith('-')
      const key = desc ? raw.slice(1) : raw
      const va = (a as Record<string, unknown>)[key]
      const vb = (b as Record<string, unknown>)[key]
      if (va === vb) continue
      if (va == null) return desc ? 1 : -1
      if (vb == null) return desc ? -1 : 1
      const cmp =
        typeof va === 'number' && typeof vb === 'number'
          ? va - vb
          : String(va).localeCompare(String(vb), 'pt-BR', { numeric: true })
      if (cmp !== 0) return desc ? -cmp : cmp
    }
    return 0
  })
}
function applySimpleFilter<T>(rows: T[], filter?: string): T[] {
  if (!filter || !filter.trim()) return rows
  const eq = /^([a-zA-Z0-9_]+)\s*=\s*["']([^"']*)["']$/.exec(filter.trim())
  if (eq) return rows.filter((r) => String((r as Record<string, unknown>)[eq[1]] ?? '') === eq[2])
  return rows
}
function toPlain(input: unknown): Record<string, unknown> {
  if (input instanceof FormData) {
    const out: Record<string, unknown> = {}
    input.forEach((v, k) => {
      out[k] = v instanceof File ? v.name : v
    })
    return out
  }
  return { ...((input as Record<string, unknown>) || {}) }
}

type Listener = (token: string, model: any) => void
const listeners = new Set<Listener>()
const authState = { token: '', record: null as any, model: null as any, isValid: false }

function syncSession(session: Session | null) {
  const m = toModel(session?.user)
  authState.token = session?.access_token || ''
  authState.record = m
  authState.model = m
  authState.isValid = Boolean(session?.access_token && m)
  listeners.forEach((cb) => {
    try {
      cb(authState.token, authState.record)
    } catch {
      /* noop */
    }
  })
}

void supabase.auth.getSession().then(({ data }) => syncSession(data.session))
supabase.auth.onAuthStateChange((_ev, session) => syncSession(session))

const pb = {
  authStore: {
    get token() {
      return authState.token
    },
    get record() {
      return authState.record
    },
    get model() {
      return authState.model
    },
    get isValid() {
      return authState.isValid
    },
    onChange(cb: Listener) {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
    clear() {
      syncSession(null)
      void supabase.auth.signOut()
    },
    save(token: string, model: any) {
      authState.token = token
      authState.record = model
      authState.model = model
      authState.isValid = Boolean(token && model)
      listeners.forEach((cb) => {
        try {
          cb(authState.token, authState.record)
        } catch {
          /* noop */
        }
      })
    },
  },
  collection<T = any>(name: string) {
    return {
      async getFullList<R = T>(opts?: {
        sort?: string
        filter?: string
        expand?: string
      }): Promise<R[]> {
        const { data, error } = await supabase.from(name).select('id,data,created,updated')
        if (error) throw error
        return sortItems(
          applySimpleFilter(
            ((data ?? []) as JsonbRow[]).map((r) => unpack<R>(r)),
            opts?.filter,
          ),
          opts?.sort,
        )
      },
      async getList<R = T>(
        page = 1,
        perPage = 30,
        opts?: { sort?: string; filter?: string; expand?: string },
      ) {
        const all = await this.getFullList<R>(opts)
        const start = Math.max(0, (page - 1) * perPage)
        return {
          page,
          perPage,
          totalItems: all.length,
          totalPages: Math.max(1, Math.ceil(all.length / perPage)),
          items: all.slice(start, start + perPage),
        }
      },
      async getOne<R = T>(id: string, _opts?: { expand?: string }): Promise<R> {
        const { data, error } = await supabase
          .from(name)
          .select('id,data,created,updated')
          .eq('id', id)
          .single()
        if (error) throw error
        return unpack<R>(data as JsonbRow)
      },
      async getFirstListItem<R = T>(
        filter: string,
        opts?: { sort?: string; expand?: string },
      ): Promise<R> {
        const all = await this.getFullList<R>({ filter, sort: opts?.sort })
        if (!all.length) throw new Error(`Registro não encontrado em ${name}`)
        return all[0]
      },
      async create<R = T>(body: unknown): Promise<R> {
        const clean = toPlain(body)
        delete clean.id
        delete clean.created
        delete clean.updated
        const { data, error } = await supabase
          .from(name)
          .insert({ data: clean })
          .select('id,data,created,updated')
          .single()
        if (error) throw error
        return unpack<R>(data as JsonbRow)
      },
      async update<R = T>(id: string, body: unknown): Promise<R> {
        const patch = toPlain(body)
        const { data: ex, error: fe } = await supabase
          .from(name)
          .select('id,data')
          .eq('id', id)
          .single()
        if (fe) throw fe
        const merged = { ...((ex as JsonbRow)?.data ?? {}), ...patch }
        delete merged.id
        delete merged.created
        delete merged.updated
        const { data, error } = await supabase
          .from(name)
          .update({ data: merged, updated: new Date().toISOString() })
          .eq('id', id)
          .select('id,data,created,updated')
          .single()
        if (error) throw error
        return unpack<R>(data as JsonbRow)
      },
      async delete(id: string): Promise<boolean> {
        const { error } = await supabase.from(name).delete().eq('id', id)
        if (error) throw error
        return true
      },
      async subscribe(_topic: string, callback: (e: { action: string; record: T }) => void) {
        const ch = supabase
          .channel(`${esquema}:${name}`)
          .on('postgres_changes', { event: '*', schema: esquema, table: name }, (payload) => {
            const action =
              payload.eventType === 'INSERT'
                ? 'create'
                : payload.eventType === 'DELETE'
                  ? 'delete'
                  : 'update'
            callback({ action, record: unpack<T>((payload.new || payload.old || {}) as JsonbRow) })
          })
          .subscribe()
        return async () => {
          await supabase.removeChannel(ch)
        }
      },
      async authWithPassword(email: string, password: string) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        })
        if (error) throw error
        syncSession(data.session)
        return { token: authState.token, record: authState.record }
      },
      async authRefresh() {
        const { data, error } = await supabase.auth.getSession()
        if (error || !data.session) throw error || new Error('Sessão expirada')
        syncSession(data.session)
        return { token: authState.token, record: authState.record }
      },
      async requestPasswordReset(email: string) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase())
        if (error) throw error
      },
      async confirmPasswordReset(_token: string, password: string) {
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
      },
    }
  },
  async send<R = any>(path: string, _opts?: Record<string, unknown>): Promise<R> {
    if (/enviar|send|meta_oauth|meta_disconnect/i.test(path)) {
      throw new Error('Envio externo e conexão Meta/Instagram DM desabilitados em homologação.')
    }
    return { ok: true, dryRun: true, path } as R
  },
  files: {
    getURL(_record: unknown, filename: string) {
      return filename || ''
    },
  },
}

export default pb
