import type { Metadata } from 'next'
import { Phone, Mail, MapPin, Clock, MessageCircle } from 'lucide-react'
import { InstitutionalPage, Notice } from '@/components/institutional/InstitutionalPage'

export const metadata: Metadata = {
  title: 'Fale conosco — Supermercado Vila Aurora',
  description: 'Canais de atendimento e horário de funcionamento do Supermercado Vila Aurora.',
}

const channels = [
  { icon: Phone, label: 'Telefone', value: '(00) 0000-0000' },
  { icon: MessageCircle, label: 'WhatsApp', value: '(00) 00000-0000' },
  { icon: Mail, label: 'E-mail', value: 'contato@supermercado.com.br' },
  { icon: MapPin, label: 'Loja', value: 'Av. das Palmeiras, 1200, Centro, Vila Aurora/SP, CEP 00000-000' },
  {
    icon: Clock,
    label: 'Horário',
    value: 'Segunda a sábado, das 7h às 20h. Domingo, das 7h às 12h.',
  },
]

export default function ContatoPage() {
  return (
    <InstitutionalPage
      title="Fale conosco"
      intro="Canais para dúvidas, trocas e para cancelar um pedido que já entrou em separação."
    >
      <Notice>
        Telefones, e-mail e endereço são fictícios de propósito, pois a loja é um projeto de demonstração e
        não há atendimento real.
      </Notice>

      <dl className="space-y-3">
        {channels.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-start gap-4 bg-white border border-gray-200/70 rounded-2xl p-5">
            <Icon aria-hidden="true" className="w-5 h-5 mt-0.5 flex-shrink-0 text-leaf-700" />
            <div>
              <dt className="text-sm text-gray-500">{label}</dt>
              <dd className="font-medium text-ink">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </InstitutionalPage>
  )
}
