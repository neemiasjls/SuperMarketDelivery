import type { Metadata } from 'next'
import Link from 'next/link'
import { InstitutionalPage, Section, Notice } from '@/components/institutional/InstitutionalPage'
import { DELIVERY_FEE, FREE_SHIPPING_THRESHOLD, PIX_DISCOUNT_PERCENT } from '@/lib/shop'
import { formatCurrency } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Quem somos — Supermercado Vila Aurora',
  description: 'Conheça o Supermercado Vila Aurora, loja online de supermercado com entrega, e saiba que se trata de um projeto de demonstração.',
}

export default function SobrePage() {
  return (
    <InstitutionalPage
      title="Quem somos"
      intro="O Supermercado Vila Aurora é uma loja online de supermercado com entrega em casa: hortifruti, açougue, padaria, bebidas e mercearia no mesmo carrinho."
    >
      <Notice>
        Esta é uma loja fictícia, feita como projeto de portfólio. Os produtos, o endereço, os telefones e o
        nome Vila Aurora são inventados e nenhum pedido feito aqui chega a ser entregue.
      </Notice>

      <Section title="Como a loja funciona">
        <p>
          Você escolhe os produtos por departamento, pela busca ou pelas ofertas da semana, monta o carrinho e
          agenda a entrega em uma janela de 2 horas. O atendimento funciona de segunda a sábado, das 7h às 20h, e aos domingos, das 7h às 12h.
        </p>
        <p>
          O frete custa {formatCurrency(DELIVERY_FEE)} e é grátis em compras a partir de{' '}
          {formatCurrency(FREE_SHIPPING_THRESHOLD)} em produtos. Pagando com Pix, o desconto é de{' '}
          {PIX_DISCOUNT_PERCENT}%.
        </p>
      </Section>

      <Section title="Por que este projeto existe">
        <p>
          A loja foi criada para demonstrar uma compra online completa, do catálogo ao acompanhamento do
          pedido: cadastro e login, carrinho, endereços, agendamento de entrega, pagamento e histórico de
          pedidos. O Pix é simulado e não movimenta dinheiro, e o site não coleta dados de cartão.
        </p>
        <p>
          Como não há uma empresa por trás, não há CNPJ, razão social nem endereço real para informar aqui.
          Os canais de atendimento exibidos no site também são de demonstração.
        </p>
      </Section>

      <Section title="Quer ver como funciona?">
        <p>
          Leia o passo a passo em <Link href="/como-comprar" className="text-leaf-700 underline">Como comprar</Link>{' '}
          ou comece pelas <Link href="/ofertas" className="text-leaf-700 underline">ofertas da semana</Link>.
        </p>
      </Section>
    </InstitutionalPage>
  )
}
