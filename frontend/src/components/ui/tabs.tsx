import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/lib/utils'

const Tabs = TabsPrimitive.Root

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'inline-flex h-11 items-center justify-center rounded-xl bg-slate-100 p-1 text-slate-500',
      className
    )}
    {...props}
  />
))
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex items-center justify-center whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-none data-[state=active]:border data-[state=active]:border-slate-200 cursor-pointer',
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      'mt-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

/** Underline row used on a record (customer, loan). Overrides the default pill. */
export const sectionTabListClass =
  '!flex !h-10 !w-full !items-center !justify-start !gap-0 !overflow-x-auto !rounded-none !bg-white !p-0'

export const sectionTabClass =
  '!h-10 !shrink-0 !rounded-none !border-x-0 !border-t-0 !border-b-2 !border-transparent !bg-transparent !px-3.5 !py-0 !text-[13px] !font-medium !text-slate-500 !shadow-none hover:!text-slate-900 data-[state=active]:!border-x-0 data-[state=active]:!border-t-0 data-[state=active]:!border-b-2 data-[state=active]:!border-blue-600 data-[state=active]:!bg-transparent data-[state=active]:!text-slate-900 data-[state=active]:!shadow-none'

export { Tabs, TabsList, TabsTrigger, TabsContent }
