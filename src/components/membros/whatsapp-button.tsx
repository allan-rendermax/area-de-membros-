import { WhatsAppIcon } from './icons'

export function WhatsAppFloating({ href, className = 'right-5 bottom-5' }: { href: string | null; className?: string }) {
  if (!href) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com o suporte"
      className={`fixed ${className} z-40 grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-texto shadow-lg hover:brightness-110`}
    >
      <WhatsAppIcon />
    </a>
  )
}
