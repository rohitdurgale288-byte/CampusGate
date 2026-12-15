import React from 'react';
import { ArrowRight } from 'lucide-react';

export function InteractiveHoverButton({
  children,
  className = '',
  icon = null,
  type = 'button',
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`group relative w-auto cursor-pointer overflow-hidden rounded-md border border-[#D1D5DB] bg-white px-6 py-2.5 text-center text-xs font-medium text-[#111827] transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      <div className="flex items-center justify-center gap-2.5">
        <div
          className={`h-2 w-2 shrink-0 rounded-full bg-[#13294B] transition-all duration-300 ${
            disabled ? 'opacity-0' : 'group-hover:scale-[160]'
          }`}
          aria-hidden="true"
        />
        {icon && (
          <span
            className={`inline-flex items-center transition-all duration-300 ${
              disabled ? '' : 'group-hover:translate-x-12 group-hover:opacity-0'
            }`}
          >
            {icon}
          </span>
        )}
        <span
          className={`inline-block transition-all duration-300 ${
            disabled ? '' : 'group-hover:translate-x-12 group-hover:opacity-0'
          }`}
        >
          {children}
        </span>
      </div>

      {!disabled && (
        <div className="absolute inset-0 z-10 flex translate-x-12 items-center justify-center gap-2.5 text-white opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
          {icon}
          <span>{children}</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </div>
      )}
    </button>
  );
}
