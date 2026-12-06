'use client'
import { useState, useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Banner } from '@/types'
import { cn } from '@/lib/utils'
import { Price } from '@/components/ui/Price'

interface BannerCarouselProps {
  banners: Banner[]
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia(REDUCED_MOTION)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export function BannerCarousel({ banners }: BannerCarouselProps) {
  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(false)
  // Quem pediu menos movimento ao sistema troca de destaque só pelos botões.
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  )

  useEffect(() => {
    if (paused || reducedMotion || banners.length < 2) return
    const timer = setInterval(() => {
      setCurrent(i => (i + 1) % banners.length)
    }, 6000)
    return () => clearInterval(timer)
  }, [banners.length, paused, reducedMotion])

  function prev() {
    setCurrent(i => (i - 1 + banners.length) % banners.length)
  }

  function next() {
    setCurrent(i => (i + 1) % banners.length)
  }

  if (banners.length === 0) return null
  const active = banners[current] ?? banners[0]

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques da loja"
      className="relative w-full rounded-3xl overflow-hidden transition-colors duration-700"
      style={{ backgroundColor: active.bgColor }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="grid md:grid-cols-[1fr_1.15fr] min-h-[360px] md:min-h-[340px]">

        {/* Texto */}
        <div className="relative z-10 flex flex-col justify-center gap-4 px-6 py-8 md:px-12 order-2 md:order-1">
          {banners.map((banner, idx) => (
            <div
              key={banner.id}
              aria-hidden={idx !== current}
              className={cn(
                'transition-all duration-500',
                idx === current ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 absolute pointer-events-none'
              )}
            >
              <h2 className="font-display text-white font-extrabold text-4xl md:text-5xl leading-[1.02] max-w-[14ch]">
                {banner.title}
              </h2>
              {banner.subtitle && (
                <p className="mt-3 text-white/75 text-base md:text-lg max-w-[38ch] leading-relaxed">
                  {banner.subtitle}
                </p>
              )}
              <Link
                href={banner.link}
                tabIndex={idx === current ? 0 : -1}
                className="mt-6 inline-flex items-center h-12 px-6 rounded-xl bg-yolk-400 hover:bg-yolk-300 text-leaf-900 font-semibold transition-colors"
              >
                {banner.cta ?? 'Ver ofertas'}
              </Link>
            </div>
          ))}

          {/* Controles */}
          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={prev}
              className="w-9 h-9 rounded-full border border-white/25 text-white flex items-center justify-center hover:bg-white/10 transition-colors"
              aria-label="Destaque anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex gap-1.5">
              {banners.map((b, idx) => (
                <button
                  key={b.id}
                  onClick={() => setCurrent(idx)}
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-300',
                    idx === current ? 'w-8 bg-yolk-400' : 'w-3 bg-white/30 hover:bg-white/60'
                  )}
                  aria-label={`Ir para destaque ${idx + 1}: ${b.title}`}
                  aria-current={idx === current}
                />
              ))}
            </div>
            <button
              onClick={next}
              className="w-9 h-9 rounded-full border border-white/25 text-white flex items-center justify-center hover:bg-white/10 transition-colors"
              aria-label="Próximo destaque"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Foto + etiqueta */}
        <div className="relative order-1 md:order-2 h-52 md:h-auto md:m-3 md:rounded-[20px] overflow-hidden">
          {banners.map((banner, idx) => (
            <Image
              key={banner.id}
              src={banner.image}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 55vw"
              className={cn(
                'object-cover transition-opacity duration-700',
                idx === current ? 'opacity-100' : 'opacity-0'
              )}
              priority={idx === 0}
            />
          ))}

          {active.highlight && (
            <Link
              key={active.id}
              href={active.link}
              tabIndex={-1}
              className="absolute right-4 bottom-4 md:right-6 md:bottom-6 -rotate-3 hover:rotate-0 transition-transform"
            >
              <span className="relative block bg-yolk-400 text-leaf-900 rounded-xl pl-7 pr-5 py-3 shadow-[0_12px_24px_-8px_rgba(0,0,0,0.45)]">
                {/* furinho da etiqueta */}
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-leaf-900/25" />
                <span className="block text-xs font-semibold mb-1">{active.highlight.name}</span>
                <Price value={active.highlight.price} unit={active.highlight.unit} size="lg" />
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
