"use client";

import { useFormStatus } from "react-dom";
import type { MouseEvent } from "react";
import { Button, type ButtonProps } from "./button";

/** Submit button that disables itself while its form action is pending. */
export function SubmitButton({ children, pendingText, ...props }: ButtonProps & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" disabled={pending || props.disabled} {...props}>
      {pending ? (pendingText ?? "กำลังบันทึก…") : children}
    </Button>
  );
}

/** Submit button that requires explicit confirmation before a destructive action. */
export function ConfirmSubmit({
  children,
  message = "ยืนยันการลบ? การกระทำนี้ย้อนกลับไม่ได้",
  ...props
}: ButtonProps & { message?: string }) {
  const { pending } = useFormStatus();
  function onClick(e: MouseEvent<HTMLButtonElement>) {
    if (!window.confirm(message)) e.preventDefault();
  }
  return (
    <Button type="submit" variant="danger" size="sm" disabled={pending} onClick={onClick} {...props}>
      {children}
    </Button>
  );
}
