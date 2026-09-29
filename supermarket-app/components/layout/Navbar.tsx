'use client'
import Link from 'next/link'
import { useState, useRef, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Grid3X3, ChevronDown, ChevronRight } from 'lucide-react'
import { departments } from '@/data/departments'
import { DepartmentIcon } from '@/components/icons/DepartmentIcon'

export function Navbar() {
  const [deptOpen, setDeptOpen] = useState(false)
  const [hoveredDept, setHoveredDept] = useState<string | null>(null)
  const deptRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (deptRef.current && !deptRef.current.contains(e.target as Node)) setDeptOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const activeDept = departments.find(d => d.slug === hoveredDept) ?? departments[0]

  return (
    <nav aria-label="Principal" className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 flex items-center">
        {/* Departamentos */}
        <div ref={deptRef} className="relative flex-shrink-0">
          <button
            onClick={() => setDeptOpen(v => !v)}
            className={`flex items-center gap-2 pl-0 pr-4 py-3 font-semibold text-sm transition-colors ${deptOpen ? 'text-leaf-700' : 'text-ink hover:text-leaf-700'}`}
          >
            <Grid3X3 className="w-4 h-4" />
            Departamentos
            <ChevronDown className={`w-4 h-4 transition-transform ${deptOpen ? 'rotate-180' : ''}`} />
          </button>

          {deptOpen && (
            <div className="absolute top-full left-0 w-[calc(100vw-2rem)] md:w-[640px] max-h-[70vh] overflow-y-auto bg-white shadow-[0_24px_48px_-12px_rgba(19,56,39,0.25)] rounded-b-2xl border border-gray-200 z-50 flex">
              <div className="w-full md:w-52 md:border-r border-gray-100 py-2">
                {departments.map(dept => (
                  <Link key={dept.id} href={`/departamentos/${dept.slug}`}
                    className="flex items-center justify-between px-4 py-2.5 text-sm text-gray-700 hover:bg-leaf-50 hover:text-leaf-800 group"
                    onMouseEnter={() => setHoveredDept(dept.slug)}
                    onClick={() => setDeptOpen(false)}>
                    <div className="flex items-center gap-2.5">
                      <span className="text-gray-400 group-hover:text-leaf-600 transition-colors">
                        <DepartmentIcon slug={dept.slug} className="w-4 h-4" />
                      </span>
                      <span className="font-medium">{dept.name}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-leaf-600" />
                  </Link>
                ))}
              </div>
              <div className="hidden md:block flex-1 p-4">
                <p className="flex items-center gap-2 font-display text-base font-bold text-ink mb-3 px-3">
                  <DepartmentIcon slug={activeDept.slug} className="w-3.5 h-3.5" />
                  {activeDept.name}
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {activeDept.categories.map(cat => (
                    <Link key={cat.id}
                      href={`/departamentos/${activeDept.slug}/${cat.slug}`}
                      className="flex items-center px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-leaf-50 hover:text-leaf-700 transition-colors"
                      onClick={() => setDeptOpen(false)}>
                      <span>{cat.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-gray-200 mx-2 flex-shrink-0" />

        <div className="flex-1 min-w-0 flex overflow-x-auto scrollbar-hide">
          {[
            { href: '/mais-vendidos', label: 'Mais vendidos' },
            { href: '/ofertas',       label: 'Ofertas', accent: true },
            { href: '/departamentos/acougue',    label: 'Açougue' },
            { href: '/departamentos/hortifruti', label: 'Hortifruti' },
            { href: '/receitas',      label: 'Receitas' },
          ].map(link => {
            const active = pathname === link.href
            return (
              <Link key={link.href} href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`relative px-3 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  link.accent ? 'text-tomato-600 hover:text-tomato-700'
                  : active ? 'text-leaf-800' : 'text-gray-600 hover:text-leaf-700'
                }`}>
                {link.label}
                {active && <span className="absolute left-3 right-3 bottom-0 h-0.5 rounded-full bg-current" />}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
