import { Card, CardContent, PageHeader } from "../Components/ui";

const Placeholder = ({ title, description, icon: Icon }) => {
 return (
  <div className="space-y-6">
   <PageHeader title={title} description={description} />

   <Card>
    <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
     {Icon && (
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
       <Icon className="h-7 w-7" />
      </div>
     )}
     <div className="space-y-1">
      <p className="text-base font-semibold text-foreground">Coming soon</p>
      <p className="mx-auto max-w-md text-sm text-muted-foreground">
       {description}
      </p>
     </div>
    </CardContent>
   </Card>
  </div>
 );
};

export default Placeholder;
