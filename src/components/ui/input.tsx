"use client";

import { type InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", id, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={id}
            className="font-data text-xs uppercase tracking-wider text-base-400"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={`rounded-xl border border-base-700 bg-base-900 px-4 py-3 text-cream placeholder:text-base-600 focus:border-saffron focus:outline-none ${className}`}
          {...props}
        />
        {error && <p className="text-xs text-paprika">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";
