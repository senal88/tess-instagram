// GERADO por scripts/app_brand.py a partir do kit da marca. Não editar.
import { brand } from '../../brand'

type Props = { variant?: 'light' | 'dark' | 'auto'; className?: string }

export function BrandHeader({ variant = 'auto', className }: Props) {
  return (
    <a
      data-brand="header"
      href={brand.header.href}
      aria-label={`${brand.name} — início`}
      className={className}
    >
      <img
        src={variant === 'light' ? brand.header.light : brand.header.dark}
        alt={brand.name}
        height={28}
        className={`h-7 w-auto object-contain ${variant === 'auto' ? 'dark:hidden' : ''}`}
      />
      {variant === 'auto' && (
        <img
          src={brand.header.light}
          alt={brand.name}
          height={28}
          className="hidden dark:block h-7 w-auto max-w-full object-contain"
        />
      )}
    </a>
  )
}
