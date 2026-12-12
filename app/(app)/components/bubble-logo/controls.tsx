'use client'

import { type DialConfig, DialRoot, useDialKitController } from 'dialkit'
import type { ComponentProps } from 'react'
import { createPortal } from 'react-dom'
import { BubbleLogo } from './bubble-logo'
import { defaults } from './settings'
import 'dialkit/styles.css'
import './controls.css'

const { color, lighting, smallBubbles } = defaults
const controls = {
  centerOpacity: [defaults.centerOpacity, 0, 1, 0.01],
  edgeOpacity: [defaults.edgeOpacity, 0, 3, 0.01],
  highlights: [defaults.highlights, 0, 2, 0.01],
  wobble: [defaults.wobble, 0, 1.6, 0.01],
  color: {
    iridescence: [color.iridescence, 0, 2, 0.01],
    hueShift: [color.hueShift, -180, 180, 1],
    colorBands: [color.colorBands, 0, 3, 0.05],
    filmFlow: [color.filmFlow, 0, 3, 0.01],
    centerFlow: [color.centerFlow, 0, 1, 0.01],
    swirlSize: [color.swirlSize, 0.5, 2, 0.01],
    fineDetail: [color.fineDetail, 0, 1.5, 0.01],
  },
  lighting: {
    _collapsed: true,
    lightAngle: [lighting.lightAngle, -180, 180, 1],
    fillLight: [lighting.fillLight, 0, 1, 0.01],
    reflectionBand: [lighting.reflectionBand, 0, 1, 0.01],
    rimShade: [lighting.rimShade, 0, 1, 0.01],
  },
  smallBubbles: {
    _collapsed: true,
    visible: smallBubbles.visible,
    size: [smallBubbles.size, 0.25, 1.5, 0.01],
    orbit: [smallBubbles.orbit, -90, 135, 1],
    drift: [smallBubbles.drift, 0, 2, 0.01],
  },
  floatSpeed: [defaults.floatSpeed, 0, 3, 0.01],
  reset: { type: 'action', label: 'Reset Bubble' },
} satisfies DialConfig

export default function BubbleWithControls(
  props: ComponentProps<typeof BubbleLogo>
) {
  const dial = useDialKitController('Bubble', controls, {
    id: 'ogmeta-bubble',
    persist: true,
    onAction: () => dial.resetValues(),
  })

  return (
    <>
      <BubbleLogo {...props} settings={dial.values} />
      {createPortal(
        <DialRoot
          position="bottom-right"
          defaultOpen={window.matchMedia('(min-width: 960px)').matches}
        />,
        document.body
      )}
    </>
  )
}
