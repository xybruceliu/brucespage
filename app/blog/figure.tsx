'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

// The frame every post's figures sit in: the figure, then its numbered caption.

// A figure is wider than the text on a large screen: it reaches out by BREAKOUT
// on each side of the text column (608px), so it's up to FIGURE_MAX wide, while
// its caption stays in line with the text. A figure laid out for a width is
// drawn for the width it gets, never under FIGURE_MIN: narrower than that, as on
// a phone, it scrolls sideways.
const FIGURE_MIN = 600
const FIGURE_MAX = 784
const BREAKOUT = 'min-[880px]:-mx-[88px]'
const BACK_IN = 'min-[880px]:mx-[88px]'

/** The width a figure has to draw in, from its scroller's (minus its padding) */
function useFigureWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(FIGURE_MIN)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () =>
      setWidth(
        Math.max(FIGURE_MIN, Math.min(FIGURE_MAX, element.clientWidth - 32)),
      )
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/** A figure that keeps its layout and scrolls sideways on a narrow screen */
export function Figure({
  number,
  children,
  caption,
  fixed = true,
}: {
  /** Its number in the post, which its caption leads with */
  number: number
  /** What it shows - or, for a figure laid out for a width, what it shows at a width */
  children: ReactNode | ((width: number) => ReactNode)
  caption: ReactNode
  fixed?: boolean
}) {
  const [ref, width] = useFigureWidth()
  return (
    <figure className={`not-prose my-10 ${BREAKOUT}`}>
      <div
        ref={ref}
        className={fixed ? '-mx-4 overflow-x-auto overflow-y-hidden px-4' : ''}
      >
        <div
          className={fixed ? 'mx-auto' : ''}
          style={fixed ? { width } : undefined}
        >
          {typeof children === 'function' ? children(width) : children}
        </div>
      </div>
      <figcaption
        className={`text-muted-foreground mt-4 text-sm leading-relaxed ${BACK_IN}`}
      >
        <span className="text-foreground font-medium">Fig. {number}.</span>{' '}
        {caption}
      </figcaption>
    </figure>
  )
}
