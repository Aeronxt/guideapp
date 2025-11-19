import { useToast } from "@/hooks/use-toast"
import { useIsMobile } from "@/hooks/use-mobile"
import { useIOSAlerts } from "@/hooks/use-ios-alerts"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  DynamicIslandIcon,
} from "@/components/ui/toast"

export function Toaster() {
  const { toasts } = useToast()
  const isMobile = useIsMobile()
  const { isIOS, isCapacitor } = useIOSAlerts()

  // Don't render toasts on iOS - they use native alerts instead
  if (isIOS && isCapacitor) {
    return null
  }

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, variant, ...props }) {
        // Determine the icon variant for Dynamic Island
        const iconVariant = isMobile ? (() => {
          switch (variant) {
            case "destructive":
              return "dynamic-island-error"
            default:
              return "dynamic-island-default"
          }
        })() : undefined

        return (
          <Toast key={id} variant={variant} {...props}>
            {isMobile ? (
              // Dynamic Island Layout for Mobile
              <div className="flex items-center w-full">
                <DynamicIslandIcon variant={iconVariant} />
                <div className="flex-1 min-w-0">
                  {title && <ToastTitle className="truncate">{title}</ToastTitle>}
                  {description && (
                    <ToastDescription className="truncate">{description}</ToastDescription>
                  )}
                </div>
                {action}
              </div>
            ) : (
              // Desktop Layout
              <div className="grid gap-1">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && (
                  <ToastDescription>{description}</ToastDescription>
                )}
              </div>
            )}
            {!isMobile && action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
