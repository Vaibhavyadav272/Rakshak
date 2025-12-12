import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({ label, icon, className = '', ...props }, ref) => {
  return (
    <div className="mb-5 group">
      {label && (
        <label className="block text-xs font-bold text-slate-500 mb-1.5 ml-1 uppercase tracking-wider transition-colors group-focus-within:text-brand-600">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-500 transition-colors">
            {icon}
          </div>
        )}
        <input 
          ref={ref}
          className={`w-full ${icon ? 'pl-11' : 'px-5'} py-4 bg-slate-50 border-2 border-transparent text-slate-800 placeholder-slate-400 rounded-2xl focus:bg-white focus:border-brand-200 focus:ring-4 focus:ring-brand-100 outline-none transition-all duration-300 font-medium ${className}`}
          {...props}
        />
      </div>
    </div>
  );
});

Input.displayName = 'Input';