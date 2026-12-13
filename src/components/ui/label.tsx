"use client"

import * as React from "react"
import { cn } from "@/utils/cn"

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:bg-surface-disabled peer-disabled:text-fg-disabled",
        className
      )}
      {...props}
    />
  )
}

export { Label }
