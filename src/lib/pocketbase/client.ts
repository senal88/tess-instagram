/**
 * Adaptador universal Supabase self-hosted + SSO (`tess-sso-auth`) para `tess_instagram`.
 * Envios externos Meta/Instagram DM bloqueados em homologação.
 */
import type { RealtimeChannel, Session, User } from '@supabase/supabase-js'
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
const COLUNAS = 'id,data,created,updated'
const NOME_CAMPO = /^[a-zA-Z0-9_]+$/

/** Coluna usada na consulta: id/created/updated são colunas; os demais campos ficam dentro de `data` (jsonb). */
function colunaDoCampo(campo: string): string {
  if (!NOME_CAMPO.test(campo)) throw new Error(`Campo inválido na consulta: ${campo}`)
  return campo === 'id' || campo === 'created' || campo === 'updated' ? campo : `data->>${campo}`
}

/** Valor entre aspas para a sintaxe de condições do PostgREST. */
function citar(valor: string): string {
  return '"' + valor.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'
}

interface TermoFiltro {
  campo: string
  valor: string
}
// Um termo: campo = "valor" (ou 'valor'), unidos por || (OR). Qualquer outra sintaxe é recusada.
const TERMO_FILTRO =
  /\s*([a-zA-Z0-9_]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')\s*(\|\||$)/y

function lerFiltro(filter?: string): TermoFiltro[] {
  const texto = (filter || '').trim()
  if (!texto) return []
  const termos: TermoFiltro[] = []
  let pos = 0
  while (pos < texto.length) {
    TERMO_FILTRO.lastIndex = pos
    const m = TERMO_FILTRO.exec(texto)
    if (!m) throw new Error(`Filtro não suportado: ${texto}`)
    const bruto = m[2] !== undefined ? m[2] : m[3]
    termos.push({ campo: m[1], valor: bruto.replace(/\\(.)/g, '$1') })
    pos = TERMO_FILTRO.lastIndex
    if (m[4] === '') break
  }
  return termos
}

/** Aplica o filtro na própria consulta ao banco (não no navegador). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function aplicarFiltro(q: any, filter?: string): any {
  const termos = lerFiltro(filter)
  if (termos.length === 0) return q
  if (termos.length === 1) return q.eq(colunaDoCampo(termos[0].campo), termos[0].valor)
  return q.or(termos.map((t) => `${colunaDoCampo(t.campo)}.eq.${citar(t.valor)}`).join(','))
}

/** Aplica a ordenação na consulta ao banco; "-campo" é decrescente. Nulos ficam no mesmo lugar de antes. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function aplicarOrdenacao(q: any, sort?: string): any {
  if (!sort) return q
  const campos = sort
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  for (const bruto of campos) {
    const desc = bruto.startsWith('-')
    const campo = desc ? bruto.slice(1) : bruto
    q = q.order(colunaDoCampo(campo), { ascending: !desc, nullsFirst: !desc })
  }
  return q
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
/** Canais de realtime ativos por coleção (para unsubscribe por coleção). */
const canaisAssinados = new Map<string, Set<RealtimeChannel>>()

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
        const consulta = aplicarOrdenacao(
          aplicarFiltro(supabase.from(name).select(COLUNAS), opts?.filter),
          opts?.sort,
        )
        const { data, error } = await consulta
        if (error) throw error
        return ((data ?? []) as JsonbRow[]).map((r) => unpack<R>(r))
      },
      async getList<R = T>(
        page = 1,
        perPage = 30,
        opts?: { sort?: string; filter?: string; expand?: string },
      ) {
        const inicio = Math.max(0, (page - 1) * perPage)
        const consulta = aplicarOrdenacao(
          aplicarFiltro(supabase.from(name).select(COLUNAS, { count: 'exact' }), opts?.filter),
          opts?.sort,
        )
        const { data, error, count } = await consulta.range(inicio, inicio + perPage - 1)
        if (error) throw error
        const total = count ?? 0
        return {
          page,
          perPage,
          totalItems: total,
          totalPages: Math.max(1, Math.ceil(total / perPage)),
          items: ((data ?? []) as JsonbRow[]).map((r) => unpack<R>(r)),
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
        const { items } = await this.getList(1, 1, { filter, sort: opts?.sort })
        if (!items.length) throw new Error(`Registro não encontrado em ${name}`)
        return items[0] as R
      },
      async create<R = T>(body: unknown, _opts?: { expand?: string }): Promise<R> {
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
        const conjunto = canaisAssinados.get(name) ?? new Set<RealtimeChannel>()
        conjunto.add(ch)
        canaisAssinados.set(name, conjunto)
        return async () => {
          conjunto.delete(ch)
          await supabase.removeChannel(ch)
        }
      },
      /** Cancela todas as assinaturas realtime desta coleção. */
      async unsubscribe() {
        const conjunto = canaisAssinados.get(name)
        if (!conjunto) return
        const canais = [...conjunto]
        conjunto.clear()
        await Promise.all(canais.map((ch) => supabase.removeChannel(ch)))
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
      async confirmPasswordReset(_token: string, password: string, _confirmacao?: string) {
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
      },
      async requestEmailChange(novoEmail: string) {
        const { error } = await supabase.auth.updateUser({
          email: novoEmail.trim().toLowerCase(),
        })
        if (error) throw error
      },
      async confirmVerification(_token: string): Promise<void> {
        throw new Error('Confirmação de e-mail por token não está disponível nesta versão.')
      },
      async confirmEmailChange(_token: string, _senha: string): Promise<void> {
        throw new Error(
          'Confirmação de troca de e-mail por token não está disponível nesta versão.',
        )
      },
    }
  },
  /** Monta um filtro com valores escapados: pb.filter('campo = {:v}', { v: 'x' }) */
  filter(raw: string, params: Record<string, unknown> = {}): string {
    return raw.replace(/\{:(\w+)\}/g, (_, chave: string) => citar(String(params[chave] ?? '')))
  },
  async send<R = any>(path: string, _opts?: Record<string, unknown>): Promise<R> {
    if (/enviar|send|meta_oauth|meta_disconnect/i.test(path)) {
      throw new Error('Envio externo e conexão Meta/Instagram DM desabilitados em homologação.')
    }
    return { ok: true, dryRun: true, path } as R
  },
  /** URL do backend (VITE_POCKETBASE_URL), com a origem atual como alternativa. */
  baseUrl:
    (import.meta.env.VITE_POCKETBASE_URL as string | undefined) ||
    (typeof window !== 'undefined' ? window.location.origin : ''),
  files: {
    getURL(_record: unknown, filename: string) {
      return filename || ''
    },
  },
}

export default pb
