'use client'

import { type DialConfig, useDialKitController } from 'dialkit'
import { DialScene, type DialSceneProps } from './dial-scene'
import { foil } from './foil'

const controls = {
  reflectivity: [0.48, 0, 1, 0.01],
  roughness: [0.5, 0, 1, 0.01],
  highlights: [1, 0, 2, 0.01],
  brightness: [1, 0.5, 1.5, 0.01],
  color: {
    iridescence: [0.9, 0, 1, 0.01],
    hueShift: [0, -180, 180, 1],
    colorBands: [2.1, 0.5, 4, 0.05],
  },
  lighting: {
    _collapsed: true,
    keyLight: {
      type: 'pad',
      x: [-0.34, -0.7, 0.7, 0.01],
      y: [0.39, -0.7, 0.7, 0.01],
    },
    fillLight: [0.34, 0, 0.8, 0.01],
    rimLight: [0.15, 0, 0.6, 0.01],
  },
  surface: {
    _collapsed: true,
    inflation: [1, 0.6, 1.3, 0.01],
    crimp: [1, 0, 2.5, 0.05],
    wrinkles: [1, 0, 4, 0.05],
    grainAmount: [0.022, 0, 0.12, 0.001],
  },
  floatSpeed: [foil.floatSpeed, 0, 3, 0.01],
  reset: { type: 'action', label: 'Reset Foil' },
} satisfies DialConfig

export default function FoilScene(props: DialSceneProps) {
  const dial = useDialKitController('Foil', controls, {
    id: 'ogmeta-foil',
    persist: true,
    onAction: () => dial.resetValues(),
  })
  const { color, lighting, surface } = dial.values

  return (
    <DialScene
      {...props}
      design={foil}
      speed={dial.values.floatSpeed}
      uniforms={{
        reflectivity: dial.values.reflectivity,
        roughness: dial.values.roughness,
        highlights: dial.values.highlights,
        brightness: dial.values.brightness,
        ...color,
        lightX: lighting.keyLight.x,
        lightY: lighting.keyLight.y,
        fillLight: lighting.fillLight,
        rimLight: lighting.rimLight,
        inflation: surface.inflation,
        crimp: surface.crimp,
        wrinkles: surface.wrinkles,
        grainAmount: surface.grainAmount,
      }}
    />
  )
}
