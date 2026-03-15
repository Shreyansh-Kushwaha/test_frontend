"use client"

import * as React from "react"

// Import secure-web package dynamically (client-side only)
let noScreenshot: ((config: any, overlayId?: string) => void) | null = null

if (typeof window !== "undefined") {
  try {
    // Import secure-web - it exports noScreenshot function
    const secureWeb = require("secure-web")
    // Handle different export patterns
    noScreenshot = 
      typeof secureWeb === "function" 
        ? secureWeb 
        : secureWeb.default || secureWeb.noScreenshot || secureWeb
  } catch (error) {
    console.warn("secure-web package not found or failed to load:", error)
  }
}

type ProtectionProviderProps = {
  children: React.ReactNode
}

export function ProtectionProvider({ children }: ProtectionProviderProps) {
  const [blurCapture, setBlurCapture] = React.useState(false)
  const [isProtected, setIsProtected] = React.useState(true)

  // Initialize secure-web protection
  React.useEffect(() => {
    if (typeof window !== "undefined" && noScreenshot) {
      try {
        noScreenshot({
          disableRightClick: true,
          disableKeyboardShortcuts: true,
          disableInspectElement: false,
          disablePrintScreen: true,
          disableScreenshot: true,
          disableFunctionKeys: true,
          disableCtrlF4: true,
          mouseLeave: true,
          mouseEnterAutoHide: false,
          ctrlOverlay: true,
          altOverlay: true,
          shiftOverlay: true,
        })
      } catch (error) {
        console.error("Failed to initialize secure-web:", error)
      }
    }
  }, [])

  React.useEffect(() => {
    let blurTimeout: NodeJS.Timeout
    let protectionTimeout: NodeJS.Timeout
    let windowsKeyPressed = false
    let printScreenPressed = false

    // Aggressive detection for Windows + PrintScreen
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      
      // Detect Windows key (Meta key on Windows)
      if (e.key === "Meta" || e.key === "OS" || e.key === "Win") {
        windowsKeyPressed = true
      }
      
      // Detect PrintScreen key
      if (e.key === "PrintScreen" || e.keyCode === 44) {
        printScreenPressed = true
        // Immediately blur and protect
        setBlurCapture(true)
        setIsProtected(false)
        e.preventDefault()
        e.stopPropagation()
        e.stopImmediatePropagation()
        
        // Keep protection active longer
        clearTimeout(protectionTimeout)
        protectionTimeout = setTimeout(() => {
          setIsProtected(true)
          setBlurCapture(false)
        }, 2000)
      }

      // Detect Windows + PrintScreen combination
      if (windowsKeyPressed && printScreenPressed) {
        setBlurCapture(true)
        setIsProtected(false)
        e.preventDefault()
        e.stopPropagation()
        e.stopImmediatePropagation()
        
        clearTimeout(protectionTimeout)
        protectionTimeout = setTimeout(() => {
          setIsProtected(true)
          setBlurCapture(false)
        }, 2000)
      }

      const isCopy = (e.ctrlKey || e.metaKey) && key === "c"
      const isPrint = (e.ctrlKey || e.metaKey) && key === "p"
      const isScreenCapture = e.key === "F12"
      const isSnippingTool = (e.shiftKey && e.metaKey && key === "s") || (e.shiftKey && e.key === "PrintScreen")

      if (isCopy || isPrint || isScreenCapture || isSnippingTool) {
        e.preventDefault()
        e.stopPropagation()
        setBlurCapture(true)
        setIsProtected(false)
        clearTimeout(blurTimeout)
        blurTimeout = setTimeout(() => {
          setBlurCapture(false)
          setIsProtected(true)
        }, 1500)
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      // Reset key states
      if (e.key === "Meta" || e.key === "OS" || e.key === "Win") {
        windowsKeyPressed = false
      }
      if (e.key === "PrintScreen" || e.keyCode === 44) {
        printScreenPressed = false
      }
    }

    // Enhanced window blur detection (Windows + PrintScreen causes window to blur)
    const onVisibilityChange = () => {
      if (document.hidden) {
        setBlurCapture(true)
        setIsProtected(false)
        clearTimeout(protectionTimeout)
        protectionTimeout = setTimeout(() => {
          setIsProtected(true)
          setBlurCapture(false)
        }, 2000)
      }
    }

    const onBlur = () => {
      // When window loses focus, it might be due to screenshot
      setBlurCapture(true)
      setIsProtected(false)
      clearTimeout(protectionTimeout)
      protectionTimeout = setTimeout(() => {
        setIsProtected(true)
        setBlurCapture(false)
      }, 1500)
    }

    const onFocus = () => {
      // When window regains focus, check if it was a screenshot attempt
      // Small delay to catch the screenshot attempt
      setTimeout(() => {
        if (document.hidden) {
          setBlurCapture(true)
          setIsProtected(false)
        }
      }, 100)
    }

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
    }

    const onDragStart = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
    }

    // Continuous monitoring for screenshot attempts
    const monitorInterval = setInterval(() => {
      // Check if window lost focus unexpectedly
      if (document.hidden && document.hasFocus() === false) {
        setBlurCapture(true)
        setIsProtected(false)
        clearTimeout(protectionTimeout)
        protectionTimeout = setTimeout(() => {
          setIsProtected(true)
          setBlurCapture(false)
        }, 1500)
      }
    }, 100) // Check every 100ms

    // Use capture phase to intercept early - highest priority
    document.addEventListener("keydown", onKeyDown, true)
    document.addEventListener("keyup", onKeyUp, true)
    document.addEventListener("contextmenu", onContextMenu, true)
    document.addEventListener("dragstart", onDragStart, true)
    document.addEventListener("visibilitychange", onVisibilityChange, true)
    window.addEventListener("blur", onBlur, true)
    window.addEventListener("focus", onFocus, true)

    return () => {
      clearInterval(monitorInterval)
      clearTimeout(blurTimeout)
      clearTimeout(protectionTimeout)
      document.removeEventListener("keydown", onKeyDown, true)
      document.removeEventListener("keyup", onKeyUp, true)
      document.removeEventListener("contextmenu", onContextMenu, true)
      document.removeEventListener("dragstart", onDragStart, true)
      document.removeEventListener("visibilitychange", onVisibilityChange, true)
      window.removeEventListener("blur", onBlur, true)
      window.removeEventListener("focus", onFocus, true)
    }
  }, [])

  const handleCopy = (e: React.ClipboardEvent) => {
    const target = e.target as HTMLElement
    // Allow copy within input fields, textareas, and contenteditable elements
    if (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable ||
      target.closest("input") ||
      target.closest("textarea") ||
      target.closest("[contenteditable]")
    ) {
      return // Allow copy in these cases
    }
    e.preventDefault()
    e.stopPropagation()
  }

  const handleCut = (e: React.ClipboardEvent) => {
    const target = e.target as HTMLElement
    // Allow cut within input fields, textareas, and contenteditable elements
    if (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable ||
      target.closest("input") ||
      target.closest("textarea") ||
      target.closest("[contenteditable]")
    ) {
      return // Allow cut in these cases
    }
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div
      className={`no-print select-none ${blurCapture ? "blur-on-capture" : ""} ${!isProtected ? "screenshot-protected" : ""}`}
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
        minHeight: "100vh",
        position: "relative",
      }}
    >
      {/* Watermark overlay when screenshot is detected */}
      {!isProtected && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0, 0, 0, 0.95)",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            transition: "opacity 0.3s ease",
          }}
        >
          <div
            style={{
              color: "white",
              fontSize: "2rem",
              fontWeight: "bold",
              textAlign: "center",
              opacity: blurCapture ? 1 : 0.5,
            }}
          >
            Screenshot Protection Active
          </div>
        </div>
      )}
      {children}
    </div>
  )
}