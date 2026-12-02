import * as React from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function TabsContainer(props: {
  'aria-label': string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn('inline-flex', props.className)}
      role="radiogroup"
      aria-label={props['aria-label']}
    >
      {props.children}
    </div>
  )
}

export function TabButton(props: {
  selected: boolean
  onClick: () => void
  'aria-label': string
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      role="radio"
      aria-label={props['aria-label']}
      aria-checked={props.selected}
      disabled={props.disabled}
      variant="ghost"
      size="icon"
      className={cn(
        'size-8 rounded-full hover:bg-transparent [&_svg]:size-3.5',
        props.selected
          ? 'text-foreground'
          : 'text-muted-foreground/60 hover:text-foreground'
      )}
      onClick={props.onClick}
    >
      {props.children}
    </Button>
  )
}
