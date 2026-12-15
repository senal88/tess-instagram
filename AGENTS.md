# AGENTS.md — proj_00_tess_instagram

## Identidade

Consumidor (`proj`) do app `tess-instagram`, construído no Skip e exportado para cá. Não é hub. Spec, card de backend e
prompts: `glob_00_skip_new/apps/tess-instagram/`. Ciclo do app: `make app SLUG=tess-instagram` no hub `glob_00_adapta_plataforma`.

## Paths

COMMIT_ROOT=~/Projects/adapta_plataforma/proj_00_tess_instagram
NO_COMMIT_ROOT=~/Projects/adapta_plataforma/proj_00_tess_instagram\_\_local

## Regras para agentes IA

1. Secrets: somente {{PLACEHOLDER}} em arquivo versionado. No browser só a anon key (`make app-config SLUG=tess-instagram` no skip_new).
2. Dado real de cliente fica no banco e no twin; nunca em código, teste, exemplo nem commit.
3. READ_ONLY_FIRST. A fonte no Skip pode estar à frente do GitHub: ler pelo MCP do Skip antes de editar aqui.
4. Migrations só pela superfície governada (`~/SYSTEM.md` §12.4).
5. Toda versão entra em `STATUS.md` (estado do app; o scorecard FASD lê este arquivo).

## Precedência de leitura

1. ~/SYSTEM.md
2. ~/Projects/AGENTS.md
3. ~/Projects/adapta_plataforma/AGENTS.md
4. Este AGENTS.md
5. `glob_00_skip_new/apps/tess-instagram/00_SPEC.md`
