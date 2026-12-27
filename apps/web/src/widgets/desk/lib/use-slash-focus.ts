import { type RefObject, useEffect } from "react";

/** Pressing `/` anywhere outside a text field moves focus to `field`. */
export function useSlashFocus(field: RefObject<HTMLTextAreaElement | null>) {
  useEffect(() => {
    function focusOnSlash(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, [contenteditable]")) return;
      event.preventDefault();
      field.current?.focus();
    }
    addEventListener("keydown", focusOnSlash);
    return () => removeEventListener("keydown", focusOnSlash);
  }, [field]);
}
