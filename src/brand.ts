// GERADO por scripts/app_brand.py a partir de brand/tess/kit.yaml. Não editar.
export const brand = {
  id: 'tess',
  name: 'TESS',
  site: 'https://tessdigital.com.br',
  header: {
    href: '/',
    light: '/brand/header-light.png',
    dark: '/brand/header-dark.png',
  },
  badge: {
    href: 'https://tessdigital.com.br',
    alt: 'TESS — tessdigital.com.br',
    light: '/brand/badge-light.png',
    dark: '/brand/badge-dark.png',
  },
  og: '/brand/og-tess.png',
  apps: [
    {
      slug: 'tess-governanca',
      titulo: 'Governança',
      url: 'https://tess-governanca.senamfo.com.br',
    },
    {
      slug: 'tess-hub',
      titulo: 'Central de aplicativos',
      url: 'https://tess-hub.senamfo.com.br',
    },
    {
      slug: 'tess-reforma-radar',
      titulo: 'Radar da Reforma',
      url: 'https://tess-radar.senamfo.com.br',
    },
    {
      slug: 'tess-crm',
      titulo: 'CRM',
      url: 'https://tess-crm.senamfo.com.br',
    },
    {
      slug: 'tess-cotacoes',
      titulo: 'Cotações',
      url: 'https://tess-cotacoes.senamfo.com.br',
    },
    {
      slug: 'tess-marketing',
      titulo: 'Marketing',
      url: 'https://tess-marketing.senamfo.com.br',
    },
    {
      slug: 'tess-whatsapp',
      titulo: 'WhatsApp',
      url: 'https://tess-whatsapp.senamfo.com.br',
    },
    {
      slug: 'tess-estrategico',
      titulo: 'Estratégia',
      url: 'https://tess-estrategico.senamfo.com.br',
    },
    {
      slug: 'tess-areas',
      titulo: 'Áreas da TESS',
      url: 'https://tess-areas.senamfo.com.br',
    },
    {
      slug: 'tess-tributario',
      titulo: 'Tributário',
      url: 'https://tess-tributario.senamfo.com.br',
    },
    {
      slug: 'tess-instagram',
      titulo: 'Instagram',
      url: 'https://tess-instagram.senamfo.com.br',
    },
    {
      slug: 'tess-helpdesk',
      titulo: 'Helpdesk',
      url: 'https://tess-helpdesk.senamfo.com.br',
    },
    {
      slug: 'tess-gotomarket',
      titulo: 'Go-to-market',
      url: 'https://tess-mercado.senamfo.com.br',
    },
  ],
} as const

export type AppSlug = (typeof brand.apps)[number]['slug']

/** Link para outro app da marca (URL de produção do ECOSYSTEM.yaml) com caminho e parâmetros. */
export function linkApp(slug: AppSlug, caminho = '/', params: Record<string, string> = {}): string {
  const app = brand.apps.find((a) => a.slug === slug)
  const url = new URL(caminho, app ? app.url : window.location.origin)
  for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v)
  return url.toString()
}
