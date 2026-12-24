import { useMemo, useState } from "react";
import { Bike, Pencil, Save, MapPin, Phone, Ban, TriangleAlert, ShieldCheck, Plus, Users } from "lucide-react";
import { PageHeader } from "../Components/ui/PageHeader";
import { Badge } from "../Components/ui/Badge";
import { Button } from "../Components/ui/Button";
import { Input } from "../Components/ui/Input";
import { Label } from "../Components/ui/Label";
import { Card } from "../Components/ui/Card";
import { Dialog } from "../Components/ui/Dialog";
import { StatCard } from "../Components/ui/StatCard";
import { AnimatedNumber } from "../Components/ui/AnimatedNumber";
import { EmptyState } from "../Components/ui/EmptyState";
import { ConfirmDialog } from "../Components/ui/ConfirmDialog";
import { useConfirm } from "../Components/ui/useConfirm";
import { toast } from "../Components/ui/toastStore";
import { useLocalCollection } from "../hooks/useLocalCollection";
import { useSettings } from "../hooks/useSettings";
import { isShowcaseAccount } from "../utils/workspace";
import { seedRiders } from "../utils/riders";

function normalizeRegion(value) {
 return String(value ?? "")
  .toLowerCase()
  .replace(/[^a-z0-9\s]/g, " ")
  .replace(/\s+/g, " ")
  .trim();
}

function riderCovers(rider, region) {
 const target = normalizeRegion(region);
 if (!target) return false;
 return (rider.regions || []).some((r) => {
  const own = normalizeRegion(r);
  return own === target || own.includes(target) || target.includes(own);
 });
}

export default function Riders() {
 const showcase = isShowcaseAccount();
 const demo = useLocalCollection("riders", seedRiders);
 const { settings, loading, error, updateSettings } = useSettings();
 const backendRiders = Array.isArray(settings?.general?.riders) ? settings.general.riders : [];
 const riders = showcase ? demo.items : backendRiders;
 const [checkingRegion, setCheckingRegion] = useState("");
 const [editing, setEditing] = useState(null);
 const [createOpen, setCreateOpen] = useState(false);
 const [busy, setBusy] = useState(false);
 const confirm = useConfirm();

 const active = riders.filter((r) => r.isActive !== false);

 const saveRiders = async (next) => {
  if (showcase) {
   demo.setItems(next);
   return;
  }
  setBusy(true);
  try {
   await updateSettings({ general: { riders: next } });
  } finally {
   setBusy(false);
  }
 };

 const saveRider = async (payload, rider) => {
  const next = rider
   ? riders.map((row) => (row.id === rider.id ? { ...row, ...payload } : row))
   : [
      ...riders,
      { id: `rider-${Date.now()}`, isActive: true, ...payload },
     ];
  await saveRiders(next);
  toast.success(rider ? "Rider updated" : "Rider added");
 };

 const regionsCovered = useMemo(() => {
  const set = new Set();
  active.forEach((r) => (r.regions || []).forEach((region) => set.add(region)));
  return [...set].sort();
 }, [active]);

 const normalized = checkingRegion.trim();
 const matches = useMemo(
  () => (normalized ? active.filter((r) => riderCovers(r, normalized)) : []),
  [active, normalized]
 );

 const deactivate = (rider) => {
  confirm.ask({
   variant: "warning",
   title: `Deactivate ${rider.name}?`,
   description: "They will no longer be offered cash-on-delivery orders. You can reactivate them later.",
   confirmLabel: "Deactivate rider",
   cancelLabel: "Keep active",
   onConfirm: async () => {
    try {
     await saveRiders(
      riders.map((row) => (row.id === rider.id ? { ...row, isActive: false } : row))
     );
     toast.success("Rider deactivated");
    } catch (err) {
     toast.error(err.message || "Could not deactivate this rider.");
    }
   },
  });
 };

 return (
  <div className="space-y-6">
   <PageHeader title="Delivery riders" description="Who delivers your orders, and where. Cash on delivery is only offered for regions a rider covers.">
    <Button className="gap-1.5" onClick={() => setCreateOpen(true)}>
     <Plus className="h-4 w-4" /> Add rider
    </Button>
   </PageHeader>

   {!showcase && (loading || busy) ? (
    <Card className="p-4 text-sm text-muted-foreground" role="status">
     {busy ? "Saving riders..." : "Loading riders..."}
    </Card>
   ) : null}
   {!showcase && error ? (
    <Card className="border-destructive/30 p-4 text-sm text-destructive" role="alert">
     Could not load riders: {error.message || error}
    </Card>
   ) : null}

   <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard label="Riders" value={<AnimatedNumber value={active.length} />} icon={Bike} sub="Active on the road" delay={0} />
    <StatCard label="Regions covered" value={<AnimatedNumber value={regionsCovered.length} />} icon={MapPin} sub="Delivery zones" delay={1} />
    <StatCard label="Cash available" value={regionsCovered.length > 0 ? "Yes" : "No"} icon={ShieldCheck} sub="Where riders cover" delay={2} />
    <StatCard label="Total riders" value={<AnimatedNumber value={riders.length} />} icon={Users} sub="Including inactive" delay={3} />
   </div>

   <Card className="space-y-2 p-4">
    <Label>Can I take cash for this region?</Label>
    <div className="max-w-xs">
     <Input value={checkingRegion} onChange={(e) => setCheckingRegion(e.target.value)} placeholder="e.g. Kumasi" aria-label="Region to check" />
    </div>
    {normalized ? (
     matches.length > 0 ? (
      <p className="flex items-start gap-2 text-sm text-success">
       <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
       <span>
        Cash on delivery is available for {normalized}. Covered by {matches.map((r) => r.name).join(", ")}.
       </span>
      </p>
     ) : (
      <p className="flex items-start gap-2 text-sm text-warning">
       <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
       <span>
        No rider covers {normalized}, so a cash order there would have no way to collect the money. Add a rider for it, or
        use a transfer method.
       </span>
      </p>
     )
    ) : null}
   </Card>

   {active.length === 0 ? (
    <EmptyState
     icon={Bike}
     title="No riders registered yet"
     description="Add the riders who collect your parcels and the regions they run. Until a rider covers a region, cash on delivery stays off there."
     action={
      <Button className="gap-1.5" onClick={() => setCreateOpen(true)}>
       <Plus className="h-4 w-4" /> Add rider
      </Button>
     }
    />
   ) : (
    <div className="grid gap-3 sm:grid-cols-2">
     {active.map((rider) => (
      <Card key={rider.id} className="space-y-3 p-4">
       <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
         <Bike className="h-4 w-4 text-muted-foreground" />
         <div>
          <p className="font-medium text-foreground">{rider.name}</p>
          {rider.phone ? (
           <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <Phone className="h-3 w-3" /> {rider.phone}
           </p>
          ) : (
           <p className="text-sm text-warning">No number on file</p>
          )}
         </div>
        </div>
        <div className="flex gap-1">
         <Button variant="ghost" size="sm" aria-label={`Edit ${rider.name}`} onClick={() => setEditing(rider)}>
          <Pencil className="h-4 w-4" />
         </Button>
         <Button variant="ghost" size="sm" className="text-destructive" aria-label={`Deactivate ${rider.name}`} onClick={() => deactivate(rider)}>
          <Ban className="h-4 w-4" />
         </Button>
        </div>
       </div>

       <div>
        <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
         <MapPin className="h-3 w-3" /> Regions
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1">
         {rider.regions?.length ? (
          rider.regions.map((region) => (
           <Badge key={region} variant="muted">
            {region}
           </Badge>
          ))
         ) : (
          <span className="text-sm text-muted-foreground">None — will not be offered cash orders</span>
         )}
        </div>
       </div>

       {rider.vehicle || rider.plate ? (
        <p className="text-sm text-muted-foreground">{[rider.vehicle, rider.plate].filter(Boolean).join(" · ")}</p>
       ) : null}
      </Card>
     ))}
    </div>
   )}

   {regionsCovered.length > 0 && (
    <p className="text-sm text-muted-foreground">Regions covered: {regionsCovered.join(", ")}</p>
   )}

   <RiderDialog
    key={editing?.id ?? "new"}
    rider={editing}
    open={createOpen || Boolean(editing)}
    onClose={() => {
     setCreateOpen(false);
     setEditing(null);
    }}
    onSave={(payload) => saveRider(payload, editing)}
   />
   <ConfirmDialog {...confirm.props} />
  </div>
 );
}

function RiderDialog({ rider, open, onClose, onSave }) {
 const [name, setName] = useState(rider?.name ?? "");
 const [phone, setPhone] = useState(rider?.phone ?? "");
 const [regions, setRegions] = useState((rider?.regions ?? []).join(", "));
 const [vehicle, setVehicle] = useState(rider?.vehicle ?? "");
 const [plate, setPlate] = useState(rider?.plate ?? "");
 const [pending, setPending] = useState(false);

 const submit = async () => {
  const list = regions
   .split(",")
   .map((r) => r.trim())
   .filter(Boolean);
  setPending(true);
  try {
   await onSave({
    name: name.trim(),
    phone: phone.trim(),
    regions: list,
    vehicle: vehicle.trim(),
    plate: plate.trim(),
   });
   onClose();
  } catch (err) {
   toast.error(err.message || "Could not save this rider.");
  } finally {
   setPending(false);
  }
 };

 return (
  <Dialog
   open={open}
   onClose={onClose}
   title={rider ? `Edit ${rider.name}` : "Add a rider"}
   description="The regions here decide where cash on delivery can be offered."
  >
   <div className="space-y-3">
    <div className="space-y-1.5">
     <Label required>Name</Label>
     <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Kofi Mensah" />
    </div>
    <div className="grid grid-cols-2 gap-3">
     <div className="space-y-1.5">
      <Label>Phone</Label>
      <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0244123456" />
     </div>
     <div className="space-y-1.5">
      <Label>Vehicle</Label>
      <Input value={vehicle} onChange={(e) => setVehicle(e.target.value)} placeholder="Motorbike" />
     </div>
    </div>
    <div className="space-y-1.5">
     <Label>Plate</Label>
     <Input value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="GR-1234-22" />
    </div>
    <div className="space-y-1.5">
     <Label>Regions</Label>
     <Input value={regions} onChange={(e) => setRegions(e.target.value)} placeholder="Accra, East Legon" />
     <p className="text-xs text-muted-foreground">Separate with commas. Add &ldquo;Nationwide&rdquo; to cover everywhere.</p>
    </div>
    <Button className="w-full gap-1.5" disabled={!name.trim() || pending} onClick={submit}>
     <Save className="h-4 w-4" /> {pending ? "Saving..." : rider ? "Save changes" : "Add rider"}
    </Button>
   </div>
  </Dialog>
 );
}
