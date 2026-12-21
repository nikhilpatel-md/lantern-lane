"use client";

import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron touch-manipulation",
  {
    variants: {
      variant: {
        primary: "bg-saffron text-ink shadow-[0_8px_0_#d86e0a] hover:brightness-105",
        peacock: "bg-peacock text-white shadow-[0_8px_0_#0b6e68]",
        paper: "border border-[#f0dcc0] bg-paper text-ink",
        ghost: "bg-transparent text-ink",
        leaf: "bg-leaf text-white",
      },
      size: {
        lg: "min-h-14 px-6 text-lg",
        md: "min-h-11 px-4 text-base",
        icon: "h-12 w-12",
      },
    },
    defaultVariants: { variant: "primary", size: "lg" },
  },
);

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
