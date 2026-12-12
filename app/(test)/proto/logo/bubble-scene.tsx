'use client'

import { type DialConfig, useDialKitController } from 'dialkit'
import { bubble } from './bubble'
import { DialScene, type DialSceneProps } from './dial-scene'

const controls = {
  centerOpacity: [0.05, 0, 1, 0.01],
  edgeOpacity: [0.71, 0, 3, 0.01],
  highlights: [1.36, 0, 2, 0.01],
  wobble: [1.29, 0, 1.6, 0.01],
  color: {
    iridescence: [1.56, 0, 2, 0.01],
    hueShift: [-121, -180, 180, 1],
    colorBands: [1.1, 0, 3, 0.05],
    filmFlow: [0.65, 0, 3, 0.01],
    centerFlow: [0.52, 0, 1, 0.01],
    swirlSize: [1.36, 0.5, 2, 0.01],
    fineDetail: [1.13, 0, 1.5, 0.01],
  },
  lighting: {
    _collapsed: true,
    lightAngle: [0, -180, 180, 1],
    fillLight: [0.26, 0, 1, 0.01],
    reflectionBand: [0.46, 0, 1, 0.01],
    rimShade: [0.3, 0, 1, 0.01],
  },
  smallBubbles: {
    _collapsed: true,
    visible: true,
    size: [1, 0.25, 1.5, 0.01],
    orbit: [0, -90, 135, 1],
    drift: [1, 0, 2, 0.01],
  },
  floatSpeed: [bubble.floatSpeed, 0, 3, 0.01],
  reset: { type: 'action', label: 'Reset Bubble' },
} satisfies DialConfig

export default function BubbleScene(props: DialSceneProps) {
  const dial = useDialKitController('Bubble', controls, {
    id: 'ogmeta-bubble',
    persist: true,
    onAction: () => dial.resetValues(),
  })
  const { color, lighting, smallBubbles } = dial.values

  return (
    <DialScene
      {...props}
      design={bubble}
      speed={dial.values.floatSpeed}
      uniforms={{
        centerOpacity: dial.values.centerOpacity,
        edgeOpacity: dial.values.edgeOpacity,
        highlights: dial.values.highlights,
        wobble: dial.values.wobble,
        ...color,
        lightAngle: lighting.lightAngle,
        fillLight: lighting.fillLight,
        reflectionBand: lighting.reflectionBand,
        rimShade: lighting.rimShade,
        bubbleSize: smallBubbles.visible ? smallBubbles.size : 0,
        bubbleOrbit: smallBubbles.orbit,
        bubbleDrift: smallBubbles.drift,
      }}
    />
  )
}
