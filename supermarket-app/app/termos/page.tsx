import type { Metadata } from 'next'
import Link from 'next/link'
import { InstitutionalPage, Section, Notice } from '@/components/institutional/InstitutionalPage'
import { DELIVERY_FEE, FREE_SHIPPING_THRESHOLD, PIX_DISCOUNT_PERCENT } from '@/lib/shop'
import { formatCurrency } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Termos de uso — Supermercado Vila Aurora',
  description: 'Regras de uso do site, pedidos, pagamento, entrega e cancelamento do Supermercado Vila Aurora.',
}

export default function TermosPage() {
  return (
    <InstitutionalPage
      title="Termos de uso"
      intro="Regras básicas para usar o site e fazer pedidos."
    >
      <Notice>
        O Supermercado Vila Aurora é uma loja fictícia de demonstração. Nenhum pedido é cobrado, separado ou
        entregue, e nada aqui constitui uma oferta de venda real.
      </Notice>

      <Section title="Conta">
        <p>
          Para finalizar pedidos é preciso ter uma conta com dados verdadeiros. Você é responsável por manter a
          senha em sigilo. O tratamento dos seus dados está descrito na{' '}
          <Link href="/privacidade" className="text-leaf-700 underline">política de privacidade</Link>.
        </p>
      </Section>

      <Section title="Pedidos e preços">
        <p>
          Os valores finais são calculados no fechamento do pedido e podem diferir das estimativas mostradas no
          carrinho. O frete é de {formatCurrency(DELIVERY_FEE)}, grátis a partir de {formatCurrency(FREE_SHIPPING_THRESHOLD)}{' '}
          em produtos. A disponibilidade depende do estoque.
        </p>
      </Section>

      <Section title="Pagamento">
        <p>
          O Pix tem {PIX_DISCOUNT_PERCENT}% de desconto e, nesta demonstração, é simulado e não movimenta dinheiro.
          Também é possível pagar na entrega, com cartão, dinheiro ou vale-alimentação. O Pix não pago em 30
          minutos cancela o pedido.
        </p>
      </Section>

      <Section title="Entrega e cancelamento">
        <p>
          As regras de janelas e agendamento estão em <Link href="/entrega" className="text-leaf-700 underline">Entrega</Link>.
          Você pode cancelar pelo site enquanto o pedido estiver aguardando pagamento ou confirmado; depois que
          entra em separação, apenas pelo atendimento.
        </p>
      </Section>

      <Section title="Venda de bebidas alcoólicas">
        <p>É proibida a venda de bebidas alcoólicas para menores de 18 anos.</p>
      </Section>
    </InstitutionalPage>
  )
}
