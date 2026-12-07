import type { Metadata } from 'next'
import './style.css'

export const metadata: Metadata = {
  title: 'Rota · İş Başvuru Takibi',
  description: 'İş başvurularını, görüşmelerini ve kariyer hedeflerini takip et.',
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="tr"><body>{children}</body></html>
}
