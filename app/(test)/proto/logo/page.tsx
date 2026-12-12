import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LogoPicker } from './picker'

export const metadata: Metadata = {
  title: 'Logo studies · ogmeta.app',
  robots: { index: false },
}

export default async function LogoPrototype(props: {
  searchParams: Promise<{ v?: string }>
}) {
  if (process.env.NODE_ENV !== 'development') notFound()

  const { v = '1' } = await props.searchParams
  return <LogoPicker initial={Number(v) - 1} />
}
