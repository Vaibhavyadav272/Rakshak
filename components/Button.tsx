import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  size = 'md',
  className = '', 
  ...props 
}) => {
  const baseStyles = "relative overflow-hidden font-bold transition-all duration-300 transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center";
  
  const sizeStyles = {
    sm: "py-2 px-4 text-xs rounded-xl",
    md: "py-3.5 px-6 text-sm rounded-2xl",
    lg: "py-4 px-8 text-base rounded-2xl"
  };

  const variants = {
    primary: "bg-gradient-to-r from-brand-600 to-rose-600 text-white shadow-lg shadow-brand-500/30 hover:shadow-brand-500/50 hover:to-rose-500",
    secondary: "bg-slate-800 text-white shadow-lg shadow-slate-800/30 hover:bg-slate-700",
    danger: "bg-gradient-to-r from-red-600 to-red-500 text-white shadow-lg shadow-red-500/30 hover:shadow-red-500/50",
    outline: "border-2 border-brand-200 text-brand-600 hover:bg-brand-50 bg-transparent",
    ghost: "bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  };

  return (
    <button 
      className={`${baseStyles} ${sizeStyles[size]} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};