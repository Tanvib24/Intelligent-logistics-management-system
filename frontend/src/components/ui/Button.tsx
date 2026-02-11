import { ButtonHTMLAttributes, forwardRef } from 'react';
import { clsx } from 'clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={clsx(
          'inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background disabled:opacity-50 disabled:pointer-events-none touch-target shadow-sm',
          {
            'bg-primary text-text-dark hover:bg-primary-600 hover:shadow-md focus:ring-primary': variant === 'primary',
            'bg-background-light text-text border border-primary/30 hover:bg-background-lighter hover:border-primary/50 focus:ring-primary': variant === 'secondary',
            'border-2 border-primary/50 bg-transparent text-text hover:bg-primary/10 hover:border-primary focus:ring-primary': variant === 'outline',
            'bg-red-600 text-text hover:bg-red-700 hover:shadow-md focus:ring-red-500': variant === 'danger',
            'px-3 py-1.5 text-sm min-h-[36px]': size === 'sm',
            'px-4 py-2 text-base min-h-[44px]': size === 'md',
            'px-6 py-3 text-lg min-h-[52px]': size === 'lg',
          },
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
