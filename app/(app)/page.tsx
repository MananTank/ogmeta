import { App } from '@/app/(app)/components/app-client'
import { HomeFooter } from '@/components/footer'
import { DEFAULT_URL } from '@/lib/constants'
import { fetchDocumentMetadata } from '@/lib/og'
import styles from './entrance.module.css'

export default async function Home() {
  const result = await fetchDocumentMetadata(DEFAULT_URL)
  const defaultURLData = result.type === 'success' ? result.data : null

  return (
    <div className={styles.home}>
      <App defaultURLData={defaultURLData} />
      <HomeFooter />
    </div>
  )
}
