// Adapted from the shadcn/ui input registry.
// https://ui.shadcn.com/docs/components/radix/input
import { cn } from "cn";
import * as React from "react";
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn("club-input", className)}
      {...props}
    />
  );
}
export { Input };
