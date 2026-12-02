'use client'

import { Monitor, Smartphone } from 'lucide-react'
import type { PreviewViewport } from '@/lib/preview-viewport'
import { TabButton, TabsContainer } from '@/components/ui/tabs-pill'

export function PreviewControls(props: {
  viewport: PreviewViewport
  onViewportChange: (v: PreviewViewport) => void
  className?: string
}) {
  return (
    <TabsContainer aria-label="Preview size" className={props.className}>
      <TabButton
        aria-label="Desktop"
        selected={props.viewport === 'desktop'}
        onClick={() => props.onViewportChange('desktop')}
      >
        <Monitor />
      </TabButton>
      <TabButton
        aria-label="Mobile"
        selected={props.viewport === 'mobile'}
        onClick={() => props.onViewportChange('mobile')}
      >
        <Smartphone />
      </TabButton>
    </TabsContainer>
  )
}
