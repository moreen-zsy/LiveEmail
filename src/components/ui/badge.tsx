import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-none border-2 px-2 py-0.5 text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-[var(--plush-ink)] bg-primary text-primary-foreground shadow-[2px_2px_0_var(--plush-shadow)]",
        secondary:
          "border-[var(--plush-seam)] bg-secondary text-secondary-foreground shadow-[2px_2px_0_var(--plush-shadow)]",
        destructive:
          "border-[var(--plush-ink)] bg-destructive text-destructive-foreground shadow-[2px_2px_0_var(--plush-shadow)]",
        outline: "border-[var(--plush-ink)] text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
