"use client"

import * as React from "react"

type ProtectedContentWrapperProps = {
  children: React.ReactNode
  className?: string
}

/**
 * Client wrapper component that prevents screenshot, text selection, and copy operations.
 * Note: This cannot fully prevent screenshots, but provides deterrents.
 */
export function ProtectedContentWrapper({
  children,
  className = "",
}: ProtectedContentWrapperProps) {
  const wrapperRef = React.useRef<HTMLDivElement | null>(null)
  const [blurCapture, setBlurCapture] = React.useState(false)

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      const isCopy = (e.ctrlKey || e.metaKey) && key === "c"
      const isPrint = (e.ctrlKey || e.metaKey) && key === "p"
      const isPrintScreen = e.key === "PrintScreen"
      const isScreenCapture = e.key === "F12"

      if (isCopy || isPrint || isPrintScreen || isScreenCapture) {
        e.preventDefault()
        e.stopPropagation()
        setBlurCapture(true)
        setTimeout(() => setBlurCapture(false), 800)
      }
    }

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
    }

    const onDragStart = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
    }

    // Use capture phase to intercept early
    document.addEventListener("keydown", onKeyDown, true)
    document.addEventListener("contextmenu", onContextMenu, true)
    document.addEventListener("dragstart", onDragStart, true)

    return () => {
      document.removeEventListener("keydown", onKeyDown, true)
      document.removeEventListener("contextmenu", onContextMenu, true)
      document.removeEventListener("dragstart", onDragStart, true)
    }
  }, [])

  const handleCopy = (e: React.ClipboardEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleCut = (e: React.ClipboardEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div
      ref={wrapperRef}
      className={`no-print select-none ${blurCapture ? "blur-on-capture" : ""} ${className}`}
      onCopy={handleCopy}
      onCut={handleCut}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={{
        userSelect: "none",
        WebkitUserSelect: "none",
        MozUserSelect: "none",
        msUserSelect: "none",
        WebkitTouchCallout: "none",
      }}
    >
      {children}
    </div>
  )
}
