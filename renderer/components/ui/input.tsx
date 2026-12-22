"use client"

import * as React from "react"
import { Input as InputPrimitive } from "@ui-sdk/react/input"
import { cn } from "cn"

type InputProps = Omit<
  React.ComponentProps<typeof InputPrimitive>,
  "onChange"
> & {
  onChange?: React.ChangeEventHandler<HTMLInputElement>
}

function Input({ className, onChange, onValueChange, ...props }: InputProps) {
  return (
    <InputPrimitive
      className={cn(
        "h-9 w-full min-w-0 rounded-lg border border-input bg-background/65 px-3 text-base text-foreground shadow-[0_1px_0_oklch(1_0_0/0.35)_inset] transition-[color,background-color,border-color,box-shadow] outline-none placeholder:text-muted-foreground hover:border-[color-mix(in_oklch,var(--input),var(--foreground)_18%)] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 read-only:bg-muted/45 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm",
        className
      )}
      onValueChange={(value, details) => {
        onValueChange?.(value, details)
        onChange?.({
          target: { value },
          currentTarget: { value },
        } as React.ChangeEvent<HTMLInputElement>)
      }}
      {...props}
    />
  )
}

export { Input }
