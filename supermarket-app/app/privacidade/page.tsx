import type { Metadata } from 'next'
import Link from 'next/link'
import { InstitutionalPage, Section, Notice } from '@/components/institutional/InstitutionalPage'

export const metadata: Metadata = {
  title: 'Política de privacidade — Supermercado Vila Aurora',
  description: 'Quais dados o site coleta, como são protegidos e como você pode baixá-los ou excluí-los, conforme a LGPD.',
}

export default function PrivacidadePage() {
  return (
    <InstitutionalPage
      title="Política de privacidade"
      intro="Explicamos de forma direta quais dados o site guarda, para que servem e como você controla cada um deles, conforme a Lei Geral de Proteção de Dados (LGPD)."
    >
      <Notice>
        Este site é uma demonstração de portfólio. Os dados descritos abaixo são tratados apenas para o
        funcionamento da própria demonstração.
      </Notice>

      <Section title="Dados que coletamos">
        <ul className="list-disc pl-5 space-y-1">
          <li>Nome, e-mail e telefone, informados no cadastro.</li>
          <li>Endereços de entrega que você cadastra.</li>
          <li>Histórico dos seus pedidos.</li>
          <li>Endereço IP, nos registros de segurança de login e de alterações na conta.</li>
        </ul>
        <p>O site não coleta dados de cartão. O pagamento com cartão é feito apenas na entrega.</p>
      </Section>

      <Section title="Como protegemos">
        <p>
          A senha é guardada somente como hash (bcrypt), nunca em texto legível. A sessão fica em um cookie
          essencial do tipo httpOnly, que o código da página não consegue ler.
        </p>
      </Section>

      <Section title="Cookies e armazenamento no navegador">
        <p>
          Usamos apenas o cookie essencial de sessão. Não há cookies de publicidade nem rastreadores de
          terceiros. O conteúdo do carrinho fica no armazenamento local do seu navegador e não é enviado ao
          servidor até você finalizar o pedido.
        </p>
      </Section>

      <Section title="Compartilhamento">
        <p>Nesta demonstração, seus dados não são compartilhados com terceiros.</p>
      </Section>

      <Section title="Seus direitos">
        <p>
          Em <Link href="/minha-conta" className="text-leaf-700 underline">Minha conta</Link> você pode baixar os
          seus dados e excluir a conta. Para outras dúvidas sobre privacidade, use a página de{' '}
          <Link href="/contato" className="text-leaf-700 underline">contato</Link>.
        </p>
      </Section>
    </InstitutionalPage>
  )
}
