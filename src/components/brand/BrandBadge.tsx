// GERADO por scripts/app_brand.py a partir do kit da marca. Não editar.
import { brand } from '../../brand'

type Props = { variant?: 'light' | 'dark' | 'auto'; className?: string }

export function BrandBadge({ variant = 'auto', className }: Props) {
  return (
    <a
      data-brand="badge"
      href={brand.badge.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={brand.badge.alt}
      className={className}
    >
      <img
        src={variant === 'light' ? brand.badge.light : brand.badge.dark}
        alt={brand.name}
        height={20}
        className={`h-5 w-auto object-contain ${variant === 'auto' ? 'dark:hidden' : ''}`}
      />
      {variant === 'auto' && (
        <img
          src={brand.badge.light}
          alt={brand.name}
          height={20}
          className="hidden dark:block h-5 w-auto max-w-full object-contain"
        />
      )}
    </a>
  )
}
