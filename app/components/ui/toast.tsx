import * as React from "react"
import * as ToastPrimitives from "@radix-ui/react-toast"
import { cva, type VariantProps } from "class-variance-authority"
import { X, CheckCircle, AlertCircle, Info, XCircle } from "lucide-react"
import { useIsMobile } from "@/hooks/use-mobile"

import { cn } from "@/lib/utils"

const ToastProvider = ToastPrimitives.Provider

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Viewport>
>(({ className, ...props }, ref) => {
  const isMobile = useIsMobile()
  
  return (
    <ToastPrimitives.Viewport
      ref={ref}
      className={cn(
        // Mobile: Dynamic Island style positioning with safe area
        isMobile 
          ? "fixed top-safe left-1/2 transform -translate-x-1/2 z-[100] flex max-h-screen flex-col-reverse p-4 max-w-[90vw]"
          : "fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]",
        className
      )}
      {...props}
    />
  )
})
ToastViewport.displayName = ToastPrimitives.Viewport.displayName

const toastVariants = cva(
  "group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden transition-all data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out data-[state=closed]:fade-out-80",
  {
    variants: {
      variant: {
        default: "border bg-background text-foreground rounded-md p-6 pr-8 shadow-lg data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full",
        destructive: "destructive group border-destructive bg-destructive text-destructive-foreground rounded-md p-6 pr-8 shadow-lg data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full",
        // Dynamic Island variants for mobile
        "dynamic-island-default": "bg-black text-white rounded-full px-6 py-3 shadow-2xl backdrop-blur-md data-[state=closed]:slide-out-to-top-full data-[state=open]:slide-in-from-top-full data-[state=open]:animate-bounce-in",
        "dynamic-island-success": "bg-black text-white rounded-full px-6 py-3 shadow-2xl backdrop-blur-md data-[state=closed]:slide-out-to-top-full data-[state=open]:slide-in-from-top-full data-[state=open]:animate-bounce-in",
        "dynamic-island-error": "bg-black text-white rounded-full px-6 py-3 shadow-2xl backdrop-blur-md data-[state=closed]:slide-out-to-top-full data-[state=open]:slide-in-from-top-full data-[state=open]:animate-bounce-in",
        "dynamic-island-warning": "bg-black text-white rounded-full px-6 py-3 shadow-2xl backdrop-blur-md data-[state=closed]:slide-out-to-top-full data-[state=open]:slide-in-from-top-full data-[state=open]:animate-bounce-in",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const Toast = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Root> &
    VariantProps<typeof toastVariants>
>(({ className, variant, ...props }, ref) => {
  const isMobile = useIsMobile()
  
  // Auto-select Dynamic Island variant for mobile
  const mobileVariant = React.useMemo(() => {
    if (!isMobile) return variant
    
    switch (variant) {
      case "destructive":
        return "dynamic-island-error"
      default:
        return "dynamic-island-default"
    }
  }, [isMobile, variant])

  return (
    <ToastPrimitives.Root
      ref={ref}
      className={cn(toastVariants({ variant: mobileVariant }), className)}
      {...props}
    />
  )
})
Toast.displayName = ToastPrimitives.Root.displayName

const ToastAction = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Action>
>(({ className, ...props }, ref) => {
  const isMobile = useIsMobile()
  
  return (
    <ToastPrimitives.Action
      ref={ref}
      className={cn(
        isMobile
          ? "inline-flex h-6 shrink-0 items-center justify-center rounded-full bg-white/20 px-3 text-xs font-medium text-white transition-colors hover:bg-white/30 focus:outline-none focus:ring-1 focus:ring-white/50"
          : "inline-flex h-8 shrink-0 items-center justify-center rounded-md border bg-transparent px-3 text-sm font-medium ring-offset-background transition-colors hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 group-[.destructive]:border-muted/40 group-[.destructive]:hover:border-destructive/30 group-[.destructive]:hover:bg-destructive group-[.destructive]:hover:text-destructive-foreground group-[.destructive]:focus:ring-destructive",
        className
      )}
      {...props}
    />
  )
})
ToastAction.displayName = ToastPrimitives.Action.displayName

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Close>
>(({ className, ...props }, ref) => {
  const isMobile = useIsMobile()
  
  return (
    <ToastPrimitives.Close
      ref={ref}
      className={cn(
        isMobile
          ? "absolute right-2 top-1/2 transform -translate-y-1/2 rounded-full p-1 text-white/70 transition-opacity hover:text-white focus:opacity-100 focus:outline-none"
          : "absolute right-2 top-2 rounded-md p-1 text-foreground/50 opacity-0 transition-opacity hover:text-foreground focus:opacity-100 focus:outline-none focus:ring-2 group-hover:opacity-100 group-[.destructive]:text-red-300 group-[.destructive]:hover:text-red-50 group-[.destructive]:focus:ring-red-400 group-[.destructive]:focus:ring-offset-red-600",
        className
      )}
      toast-close=""
      {...props}
    >
      <X className={cn(isMobile ? "h-3 w-3" : "h-4 w-4")} />
    </ToastPrimitives.Close>
  )
})
ToastClose.displayName = ToastPrimitives.Close.displayName

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Title>
>(({ className, ...props }, ref) => {
  const isMobile = useIsMobile()
  
  return (
    <ToastPrimitives.Title
      ref={ref}
      className={cn(
        isMobile ? "text-sm font-semibold text-white" : "text-sm font-semibold", 
        className
      )}
      {...props}
    />
  )
})
ToastTitle.displayName = ToastPrimitives.Title.displayName

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Description>
>(({ className, ...props }, ref) => {
  const isMobile = useIsMobile()
  
  return (
    <ToastPrimitives.Description
      ref={ref}
      className={cn(
        isMobile ? "text-xs text-white/90" : "text-sm opacity-90", 
        className
      )}
      {...props}
    />
  )
})
ToastDescription.displayName = ToastPrimitives.Description.displayName

// Dynamic Island Icon Component
const DynamicIslandIcon = ({ variant }: { variant?: string }) => {
  const iconProps = { className: "w-4 h-4 mr-2 flex-shrink-0" }
  
  switch (variant) {
    case "dynamic-island-success":
      return <CheckCircle {...iconProps} className="w-4 h-4 mr-2 flex-shrink-0 text-green-400" />
    case "dynamic-island-error":
      return <XCircle {...iconProps} className="w-4 h-4 mr-2 flex-shrink-0 text-red-400" />
    case "dynamic-island-warning":
      return <AlertCircle {...iconProps} className="w-4 h-4 mr-2 flex-shrink-0 text-yellow-400" />
    default:
      return <Info {...iconProps} className="w-4 h-4 mr-2 flex-shrink-0 text-blue-400" />
  }
}

type ToastProps = React.ComponentPropsWithoutRef<typeof Toast>

type ToastActionElement = React.ReactElement<typeof ToastAction>

export {
  type ToastProps,
  type ToastActionElement,
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
  DynamicIslandIcon,
}
