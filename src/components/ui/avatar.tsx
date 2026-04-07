import { cn, getInitials } from '@/lib/utils'

interface AvatarProps {
  src?: string
  name: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  colorSeed?: string
}

const sizeMap = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-base',
  xl: 'w-24 h-24 text-xl',
}

const colors = [
  'from-violet-500 to-purple-700',
  'from-blue-500 to-cyan-700',
  'from-emerald-500 to-teal-700',
  'from-rose-500 to-pink-700',
  'from-amber-500 to-orange-700',
  'from-sky-500 to-indigo-700',
]

function pickColor(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return colors[h % colors.length]
}

export function Avatar({ src, name, size = 'md', className, colorSeed }: AvatarProps) {
  const gradient = pickColor(colorSeed ?? name)
  // Strip CDN resize params that block cross-origin loading
  const cleanSrc = src?.replace(/[?&]type=f\d+/g, '') || undefined
  return (
    <div className={cn('rounded-full flex items-center justify-center shrink-0 overflow-hidden', sizeMap[size], className)}>
      {cleanSrc ? (
        <img src={cleanSrc} alt={name} className="w-full h-full object-cover"
          onError={e => {
            const img = e.target as HTMLImageElement
            img.style.display = 'none'
            img.nextElementSibling?.removeAttribute('hidden')
          }}
        />
      ) : null}
      <div hidden={!!cleanSrc} className={cn('w-full h-full flex items-center justify-center bg-gradient-to-br font-bold text-white', gradient)}>
        {getInitials(name)}
      </div>
    </div>
  )
}
