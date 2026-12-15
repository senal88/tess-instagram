

## Auditoria de 03/12/2026 — leitura de release e disponibilidade

AUDITED. Skip 79471: HEAD `5b29277`, publicado `5b29277`; dominio consultado `https://tess-instagram.senamfo.com.br`: TLS_FAIL. UNKNOWN: fonte nao confirmada. Sinal textual de SSO no bundle custom: None.

 Listagem remota de arquivos falhou; codigo nao auditado integralmente.

Jornada autenticada, CRUD e integracoes nao reexecutados nesta rodada; estes probes nao alteram aceites anteriores nem comprovam equivalencia entre HEAD e producao. Fonte: <HUB_TWIN>/_exports/handoffs/2026-12-03_auditoria_integral_adapta_tess/FICHAS/tess-instagram.md. `<HUB_TWIN>` e o twin declarado pelo hub Adapta. Atualizacao documental IMPLEMENTED_LOCAL, sem publicacao.

## Fontes recuperadas na continuação de 03/12/2026

Listagem Skip 79471 recuperada na continuação. src/services/auth.ts autentica pela coleção users do PocketBase; o serviço de conexão contém operações Meta, cuja execução não foi testada. Fonte lida é working tree, sem prova de igualdade à ref publicada. Evidências: `<HUB_TWIN>/_exports/audits/auditoria_integral_fechamento_20261203T174333Z_7858751e/evidence/file_list_retry.json` e `recovered_source_reads.json`. Nenhuma alteração de runtime foi feita por esta auditoria.
## Onda 3 / Consolidação Supabase + SSO (2026-12-04) — `LIVE_VALIDATED`

- **Skip Project:** `79471` (`v0.0.13`, ref `bf3a487`) | **Domínio:** `https://tess-instagram.senamfo.com.br/` (`HTTP 200` + TLS válido)
- **Backend:** Supabase self-hosted (`https://supabase.senamfo.com.br`, schema `tess_instagram`, RLS: `anon=401`, `auth=200`).
- **SSO:** `tess-sso-auth` (cookie `Domain=.senamfo.com.br`) confirmado no bundle em produção.
- **Outbound:** envio externo Meta/DM mantido bloqueado em homologação até liberação explícita.
- **Portal:** publicado e derivado em `https://tess.senamfo.com.br/catalog.json` (`sso: true`, `status: consolidado`).
