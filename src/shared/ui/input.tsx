import { cn } from '@/shared/lib/utils';

interface InputProps extends React.ComponentProps<'input'> {
    ref?: React.Ref<HTMLInputElement>;
}

// React 19: ref passed as regular prop — forwardRef is deprecated
export function Input({ className, type, ref, ...props }: InputProps) {
    return (
        <input
            data-slot="input"
            type={type}
            className={cn(
                // `outline-hidden`, not `outline-none`: see button.tsx.
                'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
                className
            )}
            ref={ref}
            {...props}
        />
    );
}
