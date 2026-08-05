"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AuthField, type AuthFieldProps } from "./auth-field";
import { PasswordStrengthMeter } from "./password-strength-meter";

interface AuthPasswordFieldProps extends Omit<AuthFieldProps, "type" | "rightSlot"> {
  /** Live field value to drive the strength meter. Omit to render a plain password field. */
  strengthValue?: string;
}

export const AuthPasswordField = forwardRef<HTMLInputElement, AuthPasswordFieldProps>(
  function AuthPasswordField({ strengthValue, containerClassName, ...props }, ref) {
    const [show, setShow] = useState(false);

    return (
      <div className={containerClassName}>
        <AuthField
          ref={ref}
          type={show ? "text" : "password"}
          rightSlot={
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="text-muted-foreground transition-colors hover:text-foreground"
              aria-label={show ? "Hide password" : "Show password"}
              tabIndex={-1}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          {...props}
        />
        {strengthValue !== undefined ? (
          <PasswordStrengthMeter value={strengthValue} className="mt-2 px-1" />
        ) : null}
      </div>
    );
  },
);
