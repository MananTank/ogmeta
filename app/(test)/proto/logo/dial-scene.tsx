'use client'

import { DialRoot } from 'dialkit'
import type { ComponentProps } from 'react'
import { createPortal } from 'react-dom'
import { Scene } from './scene'
import 'dialkit/styles.css'

type SceneProps = ComponentProps<typeof Scene>
export type DialSceneProps = Pick<SceneProps, 'canvas' | 'paused'> & {
  original: boolean
}

export function DialScene(props: SceneProps & { original: boolean }) {
  const { original, ...scene } = props
  return (
    <>
      <Scene {...scene} paused={props.paused || original} />
      {!original &&
        createPortal(
          <DialRoot
            position="bottom-right"
            defaultOpen={window.matchMedia('(min-width: 960px)').matches}
          />,
          document.body
        )}
    </>
  )
}
