import type { Metadata } from 'next'
import Link from 'next/link'
import { InstitutionalPage, Section } from '@/components/institutional/InstitutionalPage'
import { DELIVERY_FEE, FREE_SHIPPING_THRESHOLD } from '@/lib/shop'
import { formatCurrency } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Política de entrega — Supermercado Vila Aurora',
  description: 'Janelas de entrega, agendamento, frete e regras de cancelamento do Supermercado Vila Aurora.',
}

const windows = [
  { range: '8h às 10h', weekdays: true, sunday: true },
  { range: '10h às 12h', weekdays: true, sunday: true },
  { range: '14h às 16h', weekdays: true, sunday: false },
  { range: '16h às 18h', weekdays: true, sunday: false },
  { range: '18h às 20h', weekdays: true, sunday: false },
]

export default function EntregaPage() {
  return (
    <InstitutionalPage
      title="Política de entrega"
      intro="Você escolhe o dia e uma janela de 2 horas. O frete é fixo e fica grátis em compras maiores."
    >
      <Section title="Janelas de entrega">
        <div className="overflow-x-auto bg-white border border-gray-200/70 rounded-2xl">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Janelas de entrega por dia da semana</caption>
            <thead className="bg-leaf-50/70 text-ink">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Janela</th>
                <th scope="col" className="px-4 py-3 font-semibold">Segunda a sábado</th>
                <th scope="col" className="px-4 py-3 font-semibold">Domingo</th>
              </tr>
            </thead>
            <tbody>
              {windows.map(w => (
                <tr key={w.range} className="border-t border-gray-200/70">
                  <th scope="row" className="px-4 py-3 font-medium text-ink">{w.range}</th>
                  <td className="px-4 py-3">{w.weekdays ? 'Disponível' : 'Indisponível'}</td>
                  <td className="px-4 py-3">{w.sunday ? 'Disponível' : 'Indisponível'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Agendamento">
        <p>
          Você pode agendar para hoje, desde que falte pelo menos 1h30 para o início da janela, ou para qualquer
          um dos 3 dias seguintes.
        </p>
      </Section>

      <Section title="Frete">
        <p>
          O frete é de {formatCurrency(DELIVERY_FEE)}. Em compras a partir de {formatCurrency(FREE_SHIPPING_THRESHOLD)}{' '}
          em produtos, a entrega é grátis.
        </p>
      </Section>

      <Section title="Pagamento na entrega">
        <p>
          Você pode pagar com cartão, dinheiro (informando antes se precisa de troco) ou vale-alimentação. Com Pix,
          o pagamento é feito antes, pelo site.
        </p>
      </Section>

      <Section title="Cancelamento">
        <p>
          Pelo site, o pedido pode ser cancelado enquanto estiver aguardando pagamento ou confirmado. Depois que
          entra em separação, o cancelamento só é feito pelo atendimento, em <Link href="/contato" className="text-leaf-700 underline">Contato</Link>.
          Pedido com Pix não pago em 30 minutos é cancelado automaticamente.
        </p>
        <p>Lembrete: esta é uma loja de demonstração e nenhuma entrega é realizada de fato.</p>
      </Section>
    </InstitutionalPage>
  )
}
