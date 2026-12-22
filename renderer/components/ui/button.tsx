"use client"

import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/35 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-45 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_1px_0_oklch(1_0_0/0.18)_inset,0_8px_18px_-12px_oklch(0.3_0.08_45/0.7)] hover:bg-[color-mix(in_oklch,var(--primary),var(--foreground)_8%)]",
        outline:
          "border-border bg-background/70 text-foreground shadow-xs backdrop-blur-sm hover:border-input hover:bg-muted/70",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]",
        ghost:
          "text-muted-foreground hover:bg-muted/75 hover:text-foreground",
        destructive:
          "bg-destructive text-white shadow-[0_8px_18px_-12px_oklch(0.4_0.2_25/0.8)] hover:bg-[color-mix(in_oklch,var(--destructive),var(--foreground)_6%)] focus-visible:border-destructive/50 focus-visible:ring-destructive/25",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3",
        xs: "h-6 rounded-md px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 rounded-lg px-2.5 text-xs",
        lg: "h-10 px-3.5",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-lg",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type ButtonProps = Omit<
  React.ComponentProps<typeof ButtonPrimitive>,
  "children" | "onClick"
> &
  VariantProps<typeof buttonVariants> & {
    children?: React.ReactNode
    nativeButton?: boolean
    onClick?: React.MouseEventHandler<HTMLButtonElement>
  }

function Button({
  className,
  variant = "default",
  size = "default",
  nativeButton,
  onClick,
  ...props
}: ButtonProps) {
  void nativeButton
  return (
    <ButtonPrimitive
      className={cn(buttonVariants({ variant, size }), className)}
      onClick={
        onClick
          ? (event) => onClick(event as React.MouseEvent<HTMLButtonElement>)
          : undefined
      }
      {...props}
    />
  )
}

export { Button, buttonVariants }
