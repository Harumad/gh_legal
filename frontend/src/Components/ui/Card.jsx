const Card = ({ children, className = "", ...props }) => {
 return (
  <div
   className={`rounded-xl border border-border bg-card text-card-foreground shadow-card ${className}`}
   {...props}
  >
   {children}
  </div>
 );
};

const CardHeader = ({ children, className = "", ...props }) => {
 return (
  <div className={`px-5 py-4 border-b border-border ${className}`} {...props}>
   {children}
  </div>
 );
};

const CardTitle = ({ children, className = "", ...props }) => {
 return (
  <h3 className={`text-lg font-semibold text-foreground ${className}`} {...props}>
   {children}
  </h3>
 );
};

const CardDescription = ({ children, className = "", ...props }) => {
 return (
  <p className={`mt-1 text-sm text-muted-foreground ${className}`} {...props}>
   {children}
  </p>
 );
};

const CardContent = ({ children, className = "", ...props }) => {
 return (
  <div className={`px-5 py-4 ${className}`} {...props}>
   {children}
  </div>
 );
};

const CardFooter = ({ children, className = "", ...props }) => {
 return (
  <div
   className={`px-5 py-3 border-t border-border bg-muted/50 rounded-b-xl ${className}`}
   {...props}
  >
   {children}
  </div>
 );
};

Card.displayName = "Card";
CardHeader.displayName = "CardHeader";
CardTitle.displayName = "CardTitle";
CardDescription.displayName = "CardDescription";
CardContent.displayName = "CardContent";
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
