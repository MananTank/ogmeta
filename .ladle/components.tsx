import type { GlobalProvider } from '@ladle/react'
import '../app/globals.css'
import './styles.css'
import React from 'react'

export const Provider: GlobalProvider = function Provider(props) {
  return (
    <div className="bg-background text-foreground min-h-dvh font-sans antialiased">
      {props.children}
    </div>
  )
}
