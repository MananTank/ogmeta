export const defaults = {
  centerOpacity: 0.05,
  edgeOpacity: 0.71,
  highlights: 1.36,
  wobble: 1.29,
  color: {
    iridescence: 1.56,
    hueShift: -121,
    colorBands: 1.1,
    filmFlow: 0.65,
    centerFlow: 0.52,
    swirlSize: 1.36,
    fineDetail: 1.13,
  },
  lighting: {
    lightAngle: 0,
    fillLight: 0.26,
    reflectionBand: 0.46,
    rimShade: 0.3,
  },
  smallBubbles: {
    visible: true,
    size: 1,
    orbit: 0,
    drift: 1,
  },
  floatSpeed: 1.57,
}

export type BubbleSettings = typeof defaults
