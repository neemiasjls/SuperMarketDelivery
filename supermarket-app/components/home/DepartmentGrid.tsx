import Link from 'next/link'
import { Department } from '@/types'
import { DepartmentIcon } from '@/components/icons/DepartmentIcon'

interface DepartmentGridProps {
  departments: Department[]
}

export function DepartmentGrid({ departments }: DepartmentGridProps) {
  return (
    <section className="py-7" aria-labelledby="departamentos-titulo">
      <h2 id="departamentos-titulo" className="text-2xl font-bold text-ink mb-4">O que vai no carrinho hoje?</h2>

      <div className="grid grid-cols-5 md:grid-cols-10 gap-x-2 gap-y-4">
        {departments.map(dept => (
          <Link
            key={dept.id}
            href={`/departamentos/${dept.slug}`}
            className="group flex flex-col items-center gap-2 text-center"
          >
            <span className="grid place-items-center w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-white border border-gray-200/70 text-leaf-700 group-hover:bg-leaf-700 group-hover:border-leaf-700 group-hover:text-white transition-colors">
              <DepartmentIcon slug={dept.slug} className="w-6 h-6 md:w-7 md:h-7" />
            </span>
            <span className="text-xs text-gray-600 group-hover:text-leaf-800 font-medium leading-tight transition-colors">
              {dept.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
