import Link from 'next/link'
import { ArrowLeftIcon } from 'lucide-react'
import { LogoMark } from '@/components/logo-mark'
import { cn } from '@/lib/utils'

/** A round back button in the page's top left corner. The page must be positioned. */
export function TestsBackLink(props: { href: string; label: string }) {
  return (
    <Link
      href={props.href}
      aria-label={props.label}
      className="bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground absolute top-4 left-4 flex size-9 items-center justify-center rounded-full transition-colors duration-150 sm:top-6 sm:left-6"
    >
      <ArrowLeftIcon aria-hidden className="size-4" />
    </Link>
  )
}

export function TestsHeader(props: {
  title: string
  description: React.ReactNode
}) {
  // Matches TestsBody's padding plus TestsSection's, so the logo and text line up with section titles
  return (
    <header className="mx-auto max-w-xl px-8 pt-40 sm:px-10">
      <Link href="/" aria-label="og meta home" className="block w-fit">
        <LogoMark className="text-muted-foreground h-9 w-auto" />
      </Link>
      <h1 className="sr-only">{props.title}</h1>
      <p className="text-muted-foreground mt-6 max-w-md text-xl text-pretty font-normal">
        {props.description}
      </p>
    </header>
  )
}

/** Holds the page's `TestsSection`s */
export function TestsBody(props: { children: React.ReactNode }) {
  return (
    <div className="mx-auto mt-20 flex max-w-xl flex-col gap-12 px-4 sm:px-6">
      {props.children}
    </div>
  )
}

export function TestsSection(props: {
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={props.className}>
      <h2 className="text-muted-foreground mb-4 px-4 text-sm font-normal">
        {props.label}
      </h2>
      {props.children}
    </section>
  )
}

export function TestsCard(props: {
  as?: 'div' | 'ul' | 'dl'
  className?: string
  children: React.ReactNode
}) {
  const Element = props.as ?? 'div'
  return (
    <Element
      className={cn('bg-muted/50 overflow-hidden rounded-xl', props.className)}
    >
      {props.children}
    </Element>
  )
}

/** A label and value row inside a `TestsCard as="dl"`. A null value reads as not set. */
export function TestsField(props: {
  label: string
  value: React.ReactNode | null
  detail?: string
}) {
  return (
    <div className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:gap-4">
      <dt className="text-muted-foreground shrink-0 text-[13px] leading-5 sm:w-36">
        {props.label}
      </dt>
      <dd className="min-w-0 flex-1 text-sm text-pretty break-words">
        {props.value === null ? (
          <span className="text-muted-foreground/70">Not set</span>
        ) : (
          <span className="text-foreground">{props.value}</span>
        )}
        {props.detail && (
          <span className="text-muted-foreground mt-0.5 block text-[13px] leading-[18px] break-all">
            {props.detail}
          </span>
        )}
      </dd>
    </div>
  )
}
