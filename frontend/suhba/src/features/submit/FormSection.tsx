import type { ReactNode } from 'react'

interface FormSectionProps {
  title: string
  children: ReactNode
}

/**
 * Sechzehn Felder am Stück sind eine Wand. Die Überschrift sagt, womit die
 * nächsten paar Felder zu tun haben, damit man beim Ausfüllen weiß, wo man ist.
 *
 * Kein Kasten darum: `cream-bg` und `cream-card` sind beide weiß, die Füllung
 * war also unsichtbar und der Rahmen umschloss nichts. Gegliedert wird über die
 * Überschrift und den Abstand davor.
 */
export function FormSection({ title, children }: FormSectionProps): JSX.Element {
  return (
    <section className="space-y-2.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-moss m-0">
        {title}
      </h3>
      {children}
    </section>
  )
}
