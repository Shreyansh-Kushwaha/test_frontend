"use client"

import * as React from "react"
import { IconClock } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface TimePickerProps {
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
}

export function TimePicker({
  value,
  onChange,
  placeholder = "--:--",
  disabled,
}: TimePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [hour, setHour] = React.useState<string>("")
  const [minute, setMinute] = React.useState<string>("")

  React.useEffect(() => {
    if (value) {
      const [h, m] = value.split(":")
      setHour(h || "")
      setMinute(m || "")
    } else {
      setHour("")
      setMinute("")
    }
  }, [value])

  const handleHourChange = (h: string) => {
    setHour(h)
    if (minute) {
      onChange(`${h.padStart(2, "0")}:${minute.padStart(2, "0")}`)
    }
  }

  const handleMinuteChange = (m: string) => {
    setMinute(m)
    if (hour) {
      onChange(`${hour.padStart(2, "0")}:${m.padStart(2, "0")}`)
      setOpen(false)
    }
  }

  const displayValue = value || placeholder

  const hours = Array.from({ length: 24 }, (_, i) =>
    i.toString().padStart(2, "0")
  )
  const minutes = Array.from({ length: 60 }, (_, i) =>
    i.toString().padStart(2, "0")
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full pl-3 text-left font-normal",
            !value && "text-muted-foreground"
          )}
        >
          {displayValue}
          <IconClock className="ml-auto h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex">
          <div className="p-2 border-r">
            <div className="text-xs font-medium text-muted-foreground mb-2 px-2 text-center">
              Hour
            </div>
            <div className="max-h-[250px] overflow-y-auto w-16">
              {hours.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => handleHourChange(h)}
                  className={cn(
                    "w-full px-3 py-2 text-sm text-center hover:bg-accent hover:text-accent-foreground rounded-sm transition-colors",
                    hour === h && "bg-primary text-primary-foreground font-medium"
                  )}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>
          <div className="p-2">
            <div className="text-xs font-medium text-muted-foreground mb-2 px-2 text-center">
              Minute
            </div>
            <div className="max-h-[250px] overflow-y-auto w-16">
              {minutes.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleMinuteChange(m)}
                  className={cn(
                    "w-full px-3 py-2 text-sm text-center hover:bg-accent hover:text-accent-foreground rounded-sm transition-colors",
                    minute === m && "bg-primary text-primary-foreground font-medium"
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

