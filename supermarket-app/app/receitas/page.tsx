import type { Metadata } from 'next'
import Link from 'next/link'
import { ChefHat, Clock, Users } from 'lucide-react'
import { departments } from '@/data/departments'
import { DepartmentIcon } from '@/components/icons/DepartmentIcon'

const recipes = [
  { id: '1', title: 'Frango grelhado com legumes', time: '30 min', servings: 4, dept: 'acougue' },
  { id: '2', title: 'Salada Caesar clássica', time: '15 min', servings: 2, dept: 'hortifruti' },
  { id: '3', title: 'Macarrão à bolonhesa', time: '45 min', servings: 4, dept: 'mercearia' },
  { id: '4', title: 'Suco verde', time: '10 min', servings: 1, dept: 'hortifruti' },
  { id: '5', title: 'Arroz carreteiro', time: '50 min', servings: 6, dept: 'acougue' },
  { id: '6', title: 'Vitamina de banana com aveia', time: '5 min', servings: 1, dept: 'hortifruti' },
]

export const metadata: Metadata = {
  title: 'Receitas | Supermercado Vila Aurora',
  description: 'Ideias de receitas com ingredientes do Supermercado Vila Aurora.',
}

export default function ReceitasPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-8">
        <ChefHat className="w-8 h-8 text-leaf-700" />
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-ink">Receitas</h1>
          <p className="text-sm text-gray-500">Ideias para o cardápio da semana e onde achar os ingredientes na loja</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
        {recipes.map(r => (
          <div key={r.id} className="bg-white border border-gray-200/70 rounded-2xl overflow-hidden hover:border-leaf-700/30 transition-colors group">
            <div className="h-40 flex items-center justify-center bg-leaf-50/60 text-leaf-700 group-hover:bg-leaf-50 transition-colors">
              <DepartmentIcon slug={r.dept} className="w-12 h-12" />
            </div>
            <div className="p-4">
              <h2 className="font-bold text-ink mb-2">{r.title}</h2>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {r.time}</span>
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {r.servings} {r.servings === 1 ? 'porção' : 'porções'}</span>
              </div>
              <Link
                href={`/departamentos/${r.dept}`}
                className="mt-3 block text-center bg-leaf-700 text-white text-sm font-medium py-2 rounded-xl hover:bg-leaf-800 transition-colors"
              >
                Ver {departments.find(d => d.slug === r.dept)?.name.toLowerCase() ?? 'produtos'}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
