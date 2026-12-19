// Adapted from the shadcn/ui New York button registry.
// https://ui.shadcn.com/docs/components/radix/button
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Slot } from "radix-ui";
const buttonVariants = cva("club-button", {
  variants: {
    variant: {
      default: "",
      outline: "secondary",
      ghost: "iconbtn",
      link: "textlink",
      destructive: "destructive",
    },
    size: { default: "", sm: "club-button-sm", icon: "iconbtn" },
  },
  defaultVariants: { variant: "default", size: "default" },
});
function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
export { Button, buttonVariants };
