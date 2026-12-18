import React, { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export interface PanelPasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  inputClassName?: string
}

export const PanelPasswordInput = React.forwardRef<HTMLInputElement, PanelPasswordInputProps>(
  ({ className, inputClassName, ...props }, ref) => {
    const [visible, setVisible] = useState(false)

    return (
      <div className={cn('relative', className)}>
        <Input
          ref={ref}
          type={visible ? 'text' : 'password'}
          className={cn('pr-10 bg-background', inputClassName)}
          {...props}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setVisible((value) => !value)}
          className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    )
  }
)

PanelPasswordInput.displayName = 'PanelPasswordInput'
export default PanelPasswordInput
