const Badge = ({ children, variant = "default", className = "", ...props }) => {
  const variantStyles = {
    default: "bg-primary/10 text-primary border border-transparent",
    secondary: "bg-secondary text-secondary-foreground border border-transparent",
    outline: "border border-border bg-transparent text-foreground",
    success: "bg-success/10 text-success border border-transparent",
  warning: "bg-warning/15 text-warning border border-transparent",
    error: "bg-destructive/10 text-destructive border border-transparent",
    destructive: "bg-destructive/10 text-destructive border border-transparent",
  info: "bg-info/10 text-info border border-transparent",
  ai: "bg-ai/10 text-ai border border-transparent",
  muted: "bg-muted text-muted-foreground border border-transparent",
  whatsapp:
   "bg-channel-whatsapp-light text-channel-whatsapp border border-channel-whatsapp/20",
  instagram:
   "bg-channel-instagram-light text-channel-instagram border border-channel-instagram/20",
  facebook:
   "bg-channel-facebook-light text-channel-facebook border border-channel-facebook/20",
  telegram:
   "bg-channel-telegram-light text-channel-telegram border border-channel-telegram/20",
  website:
   "bg-channel-website-light text-channel-website border border-channel-website/20",
 };

 return (
  <span
   className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${
    variantStyles[variant] || variantStyles.default
   } ${className}`}
   {...props}
  >
   {children}
  </span>
 );
};

Badge.displayName = "Badge";

export { Badge };
