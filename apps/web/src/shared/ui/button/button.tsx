import type { ComponentProps } from "react";
import { cx } from "@/shared/lib";
import "./button.css";

/** `surface` says what the button sits on, which decides its hover wash. */
export function Button({
  variant = "outline",
  surface,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: "outline" | "solid"; surface?: "land" | "ground" }) {
  return (
    <button
      type={type}
      className={cx("button", variant === "solid" && "button--solid", surface && `button--on-${surface}`, className)}
      {...props}
    />
  );
}
