import type { Metadata } from 'next'
import Link from 'next/link'
import { InstitutionalPage, Section } from '@/components/institutional/InstitutionalPage'
import { FREE_SHIPPING_THRESHOLD, PIX_DISCOUNT_PERCENT } from '@/lib/shop'
import { formatCurrency } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Como comprar — Supermercado Vila Aurora',
  description: 'Passo a passo para fazer um pedido: escolher produtos, agendar a entrega, pagar e acompanhar.',
}

const steps = [
  {
    title: 'Crie sua conta ou entre',
    text: 'Você pode navegar e montar o carrinho sem conta. Para finalizar o pedido, entre ou cadastre nome, e-mail e telefone.',
  },
  {
    title: 'Escolha os produtos',
    text: 'Navegue pelos departamentos, use a busca ou veja as ofertas e os mais vendidos. O carrinho fica salvo neste navegador.',
  },
  {
    title: 'Confira o carrinho',
    text: `Ajuste as quantidades e veja o frete. Em compras a partir de ${formatCurrency(FREE_SHIPPING_THRESHOLD)} em produtos, a entrega é grátis.`,
  },
  {
    title: 'Informe o endereço e agende a entrega',
    text: 'Escolha um endereço salvo ou cadastre um novo, depois selecione o dia e a janela de 2 horas que preferir.',
  },
  {
    title: 'Escolha como pagar',
    text: `Pix, com ${PIX_DISCOUNT_PERCENT}% de desconto, ou na entrega, com cartão, dinheiro (informe o troco) ou vale-alimentação.`,
  },
  {
    title: 'Acompanhe o pedido',
    text: 'Em Meus pedidos você vê o andamento, da separação até a entrega, e pode cancelar enquanto o pedido ainda não entrou em separação.',
  },
]

export default function ComoComprarPage() {
  return (
    <InstitutionalPage
      title="Como comprar"
      intro="Do carrinho à porta de casa em seis passos."
    >
      <ol className="space-y-4">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-4 bg-white border border-gray-200/70 rounded-2xl p-5">
            <span
              aria-hidden="true"
              className="flex-shrink-0 w-9 h-9 rounded-full bg-leaf-700 text-white font-bold flex items-center justify-center"
            >
              {i + 1}
            </span>
            <div>
              <h2 className="text-lg font-bold text-ink">{step.title}</h2>
              <p className="mt-1 text-gray-700 leading-relaxed">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <Section title="Sobre o pagamento nesta demonstração">
        <p>
          O Pix é simulado e não movimenta dinheiro. O pedido com Pix não pago em 30 minutos é cancelado. O
          site não coleta dados de cartão: o pagamento com cartão acontece só na entrega.
        </p>
        <p>
          Detalhes sobre prazos e frete estão em <Link href="/entrega" className="text-leaf-700 underline">Entrega</Link>.
          Dúvidas? Veja <Link href="/contato" className="text-leaf-700 underline">Contato</Link>.
        </p>
      </Section>
    </InstitutionalPage>
  )
}
