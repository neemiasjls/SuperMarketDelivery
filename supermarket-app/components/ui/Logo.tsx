import { cn } from '@/lib/utils'

interface LogoProps {
  tone?: 'light' | 'dark'
  showTagline?: boolean
  className?: string
}

/** Marca: selo amarelo com o "s" + nome em minúsculas. */
export function Logo({ tone = 'light', showTagline = false, className }: LogoProps) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span className="grid place-items-center w-9 h-9 rounded-[10px] bg-yolk-400 text-leaf-900 font-display font-extrabold text-xl leading-none">
        s
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn(
          'font-display font-extrabold text-[19px] tracking-tight',
          tone === 'light' ? 'text-white' : 'text-ink'
        )}>
          supermercado
        </span>
        {showTagline && (
          <span className={cn('hidden sm:block text-[11px] mt-1', tone === 'light' ? 'text-leaf-200' : 'text-gray-500')}>
            Vila Aurora, desde 1995
          </span>
        )}
      </span>
    </span>
  )
}
