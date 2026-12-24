import { useMemo, useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import {
  Users,
  Star,
  UserPlus,
  ShoppingBag,
  Pencil,
  Trash2,
  Plus,
  X,
  MessageCircle,
  Search,
  Eye,
  AlertCircle,
} from "lucide-react";

import { useCustomers } from "../hooks/useCustomers";
import { useSettings } from "../hooks/useSettings";

import {
  Button,
  Input,
  Select,
  Textarea,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Badge,
  Avatar,
  EmptyState,
  StatCard,
  AnimatedNumber,
  Dialog,
  TableSkeleton,
  SocialIcon,
  ConfirmDialog,
  useConfirm,
} from "../Components/ui";

/* =========================================================
   HELPERS
======================================================== */

const statusVariants = {
  New: "info",
  Active: "success",
  Repeat: "default",
  VIP: "warning",
  "At Risk": "error",
};

const channelVariants = {
  WhatsApp: "whatsapp",
  Instagram: "instagram",
  Facebook: "facebook",
  Website: "website",
  Telegram: "telegram",
};

const getTelegramDisplayName = (customer) => {
  if (
    customer.channel !== "Telegram" &&
    customer.channel !== "telegram"
  ) {
    return customer.name || "Unknown customer";
  }

  if (customer.telegram_username) {
    const username = customer.telegram_username;

    return username.startsWith("@")
      ? username
      : `@${username}`;
  }

  const firstName = customer.telegram_first_name || "";
  const lastName = customer.telegram_last_name || "";

  if (firstName || lastName) {
    return `${firstName} ${lastName}`.trim();
  }

  return customer.name || "Unknown customer";
};

const getCustomerValue = (value, fallback = "â€”") => {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  return value;
};

const getTotalSpent = (customer, currency) => {
  if (typeof customer.totalSpent === "number") {
    return `${currency} ${customer.totalSpent}`;
  }

  return customer.totalSpent || `${currency} 0`;
};

/* =========================================================
   CUSTOMERS PAGE
======================================================== */

const Customers = () => {
  const {
    customers = [],
    loading,
    error,
    refetch,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    isOnline,
  } = useCustomers();

  const confirm = useConfirm();

  const { settings } = useSettings();

  const currency =
    settings?.general?.currency || "GHS";

  const [search, setSearch] = useState("");
  const [vipOnly, setVipOnly] = useState(false);

  const [selectedCustomerId, setSelectedCustomerId] =
    useState(null);

  const { id: routeCustomerId } = useParams();
  const appliedRouteCustomerRef = useRef(null);

  const [showCreateModal, setShowCreateModal] =
    useState(false);

  const [editing, setEditing] = useState(null);

  const [newCustomerData, setNewCustomerData] =
    useState({
      name: "",
      phone: "",
      email: "",
      location: "",
      channel: "Website",
      notes: "",
    });

  const selectedCustomer = customers.find(
    (customer) =>
      customer.id === selectedCustomerId
  );

  /* =======================================================
     DEEP LINK (?/customers/:id from notification clicks)
  ======================================================= */

  useEffect(() => {
    if (
      !routeCustomerId ||
      appliedRouteCustomerRef.current === routeCustomerId
    ) {
      return;
    }

    if (
      customers.some(
        (customer) => customer.id === routeCustomerId
      )
    ) {
      appliedRouteCustomerRef.current = routeCustomerId;
      const timer = setTimeout(() => {
        setSelectedCustomerId(routeCustomerId);
      }, 0);

      return () => clearTimeout(timer);
    }
  }, [routeCustomerId, customers]);

  /* =======================================================
     CREATE CUSTOMER
  ======================================================= */

  const handleCreateCustomer = async (event) => {
    event.preventDefault();

    const customerName =
      newCustomerData.name.trim();

    if (!customerName) return;

    try {
      const initials = customerName
        .split(/\s+/)
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

      const created = await createCustomer({
        ...newCustomerData,
        name: customerName,
        initials,
      });

      if (created?.id) {
        setSelectedCustomerId(created.id);
      }

      setShowCreateModal(false);

      setNewCustomerData({
        name: "",
        phone: "",
        email: "",
        location: "",
        channel: "Website",
        notes: "",
      });
    } catch (err) {
      console.error(
        "Failed to create customer:",
        err
      );
    }
  };

  /* =======================================================
     EDIT / DELETE CUSTOMER
  ======================================================= */

  const openEdit = (customer) => {
    setEditing({
      id: customer.id,
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      location: customer.location || "",
      status: customer.status || "New",
      notes: customer.notes || "",
    });
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editing?.id || !editing.name.trim()) return;

    try {
      await updateCustomer(editing.id, {
        ...editing,
        name: editing.name.trim(),
      });
      setEditing(null);
    } catch (err) {
      console.error("Failed to update customer:", err);
    }
  };

  const handleDelete = (customer) => {
    confirm.ask({
      title: `Delete ${getTelegramDisplayName(customer)}?`,
      description:
        "This permanently removes the customer and their history from your workspace. It cannot be undone.",
      confirmLabel: "Delete customer",
      variant: "danger",
      onConfirm: async () => {
        try {
          await deleteCustomer(customer.id);
          setSelectedCustomerId(null);
        } catch (err) {
          console.error("Failed to delete customer:", err);
        }
      },
    });
  };

  /* =======================================================
     FILTER CUSTOMERS
  ======================================================= */

  const filteredCustomers = useMemo(() => {
    const searchValue =
      search.toLowerCase().trim();

    return customers.filter((customer) => {
      const name =
        customer.name?.toLowerCase() || "";

      const displayName =
        getTelegramDisplayName(customer)
          ?.toLowerCase() || "";

      const email =
        customer.email?.toLowerCase() || "";

      const phone =
        customer.phone?.toLowerCase() || "";

      const location =
        customer.location?.toLowerCase() || "";

      const matchesSearch =
        !searchValue ||
        name.includes(searchValue) ||
        displayName.includes(searchValue) ||
        email.includes(searchValue) ||
        phone.includes(searchValue) ||
        location.includes(searchValue);

      const matchesVip =
        !vipOnly || customer.status === "VIP";

      return matchesSearch && matchesVip;
    });
  }, [customers, search, vipOnly]);

  /* =======================================================
     COUNTS
  ======================================================= */

  const totalCustomers = customers.length;

  const vipCount = customers.filter(
    (customer) => customer.status === "VIP"
  ).length;

  const newCustomers = customers.filter(
    (customer) => customer.status === "New"
  ).length;

  const ordersPlaced = customers.reduce(
    (sum, customer) => sum + (customer.orders ?? 0),
    0
  );

  /* =======================================================
     MAIN
  ======================================================= */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Customers
          </h1>

          <p className="text-sm text-muted-foreground">
            Everyone who has messaged your business across all channels.
          </p>
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <div className="relative w-64 min-w-0 max-w-full flex-1 sm:flex-none">
            <Search className="absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search customers..."
              aria-label="Search customers"
              className="pl-9"
            />
          </div>

          <Button
            variant={vipOnly ? "primary" : "outline"}
            className="shrink-0 gap-1.5 whitespace-nowrap"
            onClick={() => setVipOnly((value) => !value)}
          >
            <Star className="h-4 w-4" /> VIP
          </Button>

          <Button
            className="shrink-0 gap-1.5 whitespace-nowrap"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="h-4 w-4" /> Add customer
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Customers"
          value={<AnimatedNumber value={totalCustomers} />}
          icon={Users}
          sub="All channels"
          delay={0}
        />

        <StatCard
          label="VIP"
          value={<AnimatedNumber value={vipCount} />}
          icon={Star}
          sub="High-value buyers"
          delay={1}
        />

        <StatCard
          label="New this week"
          value={<AnimatedNumber value={newCustomers} />}
          icon={UserPlus}
          sub="Signed up in 7 days"
          delay={2}
        />

        <StatCard
          label="Orders placed"
          value={<AnimatedNumber value={ordersPlaced} />}
          icon={ShoppingBag}
          sub="By these customers"
          delay={3}
        />
      </div>

      {/* Offline / error notice */}
      {error &&
        !isOnline &&
        customers.length > 0 && (
          <div className="rounded-xl border border-warning/20 bg-warning/5 p-3 text-sm text-muted-foreground">
            You&apos;re offline â€” showing your saved
            customer data.
          </div>
        )}

      {/* Table / states */}
      {error && customers.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={AlertCircle}
            title="Failed to load customers"
            description={error}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={refetch}
              >
                Retry
              </Button>
            }
          />
        </Card>
      ) : loading && customers.length === 0 ? (
        <Card className="p-6">
          <TableSkeleton rows={6} cols={6} />
        </Card>
      ) : filteredCustomers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers yet"
          description={
            search || vipOnly
              ? "Try another search or clear the VIP filter."
              : "Customers appear automatically when people message you."
          }
          action={
            <Button
              className="gap-1.5"
              onClick={() => setShowCreateModal(true)}
            >
              <Plus className="h-4 w-4" /> Add customer
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3 font-semibold">
                    Customer
                  </th>
                  <th className="px-5 py-3 font-semibold">
                    Contact
                  </th>
                  <th className="px-5 py-3 font-semibold">
                    Orders
                  </th>
                  <th className="px-5 py-3 font-semibold">
                    Chats
                  </th>
                  <th className="px-5 py-3 font-semibold">
                    Joined
                  </th>
                  <th className="px-5 py-3 font-semibold">
                    Tags
                  </th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => {
                  const displayName =
                    getTelegramDisplayName(customer);

                  return (
                    <tr
                      key={customer.id}
                      className="border-b border-border last:border-0 hover:bg-muted/40"
                    >
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCustomerId(
                              customer.id
                            )
                          }
                          className="flex items-center gap-3 text-left"
                        >
                          <Avatar
                            name={displayName}
                            size="sm"
                            online={customer.online}
                          />

                          <div>
                            <p className="font-medium text-foreground underline-offset-4 hover:underline">
                              {displayName}
                            </p>

                            <div className="mt-0.5 flex items-center gap-1">
                              {customer.status === "VIP" && (
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              )}

                              {customer.channel && (
                                <SocialIcon
                                  name={customer.channel}
                                  size={12}
                                />
                              )}
                            </div>
                          </div>
                        </button>
                      </td>

                      <td className="px-5 py-3 text-muted-foreground">
                        <p>
                          {getCustomerValue(
                            customer.phone
                          )}
                        </p>

                        <p className="text-xs">
                          {customer.email || ""}
                        </p>
                      </td>

                      <td className="px-5 py-3">
                        {customer.orders ?? 0}
                      </td>

                      <td className="px-5 py-3">
                        {customer.conversations ?? 0}
                      </td>

                      <td className="px-5 py-3 text-muted-foreground">
                        {getCustomerValue(
                          customer.joined
                        )}
                      </td>

                      <td className="px-5 py-3">
                        <div className="flex max-w-40 flex-wrap gap-1">
                          {(customer.tags ?? []).map((tag) => (
                            <Badge
                              key={tag}
                              variant="muted"
                              className="text-[10px]"
                            >
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </td>

                      <td className="px-5 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="View / edit"
                          aria-label={`View or edit ${displayName}`}
                          onClick={() =>
                            setSelectedCustomerId(
                              customer.id
                            )
                          }
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Detail dialog */}
      {selectedCustomer && (
        <CustomerDetailDialog
          customer={selectedCustomer}
          currency={currency}
          onClose={() => setSelectedCustomerId(null)}
          onEdit={() => {
            openEdit(selectedCustomer);
            setSelectedCustomerId(null);
          }}
          onDelete={() => handleDelete(selectedCustomer)}
        />
      )}

      {/* Create customer modal */}
      {showCreateModal && (
        <CreateCustomerModal
          newCustomerData={newCustomerData}
          setNewCustomerData={setNewCustomerData}
          handleCreateCustomer={handleCreateCustomer}
          setShowCreateModal={setShowCreateModal}
        />
      )}

      {/* Edit customer modal */}
      {editing && (
        <EditCustomerModal
          editing={editing}
          setEditing={setEditing}
          handleSaveEdit={handleSaveEdit}
        />
      )}

      <ConfirmDialog
        {...confirm.props}
        onConfirm={confirm.confirmNow}
        onClose={confirm.close}
      />
    </div>
  );
};

/* =========================================================
   CUSTOMER DETAIL DIALOG
======================================================== */

const CustomerDetailDialog = ({
  customer,
  currency,
  onClose,
  onEdit,
  onDelete,
}) => {
  const displayName = getTelegramDisplayName(customer);
  const conversations = customer.conversationsList ?? [];

  const stats = [
    { label: "Orders", value: customer.orders ?? 0 },
    { label: "Chats", value: customer.conversations ?? 0 },
    {
      label: "Spent",
      value: getTotalSpent(customer, currency),
    },
  ];

  return (
    <Dialog
      open
      onClose={onClose}
      title={displayName}
      description="Customer profile and activity"
    >
      <div className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg bg-muted/60 py-2 text-center"
          >
            <p className="text-lg font-bold text-foreground">
              {stat.value}
            </p>

            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 space-y-2 text-sm text-foreground">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant={
              statusVariants[customer.status] || "default"
            }
          >
            {customer.status || "Customer"}
          </Badge>

          {customer.channel && (
            <Badge
              variant={
                channelVariants[customer.channel] ||
                "muted"
              }
            >
              {customer.channel}
            </Badge>
          )}
        </div>

        <p>
          <span className="text-muted-foreground">
            Phone:
          </span>{" "}
          {getCustomerValue(customer.phone)}
        </p>

        <p>
          <span className="text-muted-foreground">
            Email:
          </span>{" "}
          {getCustomerValue(customer.email)}
        </p>

        <p>
          <span className="text-muted-foreground">
            Location:
          </span>{" "}
          {getCustomerValue(customer.location)}
        </p>

        <p>
          <span className="text-muted-foreground">
            Joined:
          </span>{" "}
          {getCustomerValue(customer.joined)}
        </p>

        {customer.notes && (
          <p className="rounded-lg bg-muted/50 p-2.5 text-muted-foreground">
            {customer.notes}
          </p>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        <Button
          variant="outline"
          className="flex-1 gap-1.5"
          onClick={onEdit}
        >
          <Pencil className="h-4 w-4" /> Edit profile
        </Button>

        <Button
          variant="outline"
          className="flex-1 gap-1.5 text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4" /> Delete
        </Button>
      </div>

      <div className="mt-4 border-t border-border pt-4">
        <h4 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
          Recent activity
        </h4>

        <div className="max-h-44 space-y-2 overflow-y-auto">
          {conversations.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No activity recorded.
            </p>
          ) : (
            conversations.map((activity, index) => (
              <div
                key={`${activity.date}-${index}`}
                className="flex items-start gap-2.5 text-sm"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" />

                <div>
                  <p className="text-foreground">
                    {activity.preview}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {activity.date}
                    {activity.channel
                      ? ` Â· ${activity.channel}`
                      : ""}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Dialog>
  );
};

/* =========================================================
   CREATE CUSTOMER MODAL
======================================================== */

const CreateCustomerModal = ({
  newCustomerData,
  setNewCustomerData,
  handleCreateCustomer,
  setShowCreateModal,
}) => {
  const updateField = (
    field,
    value
  ) => {
    setNewCustomerData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <Card className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden">
        {/* Modal Header */}
        <CardHeader className="shrink-0 border-b border-border-light pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Users size={18} />
              </div>

              <div className="min-w-0">
                <CardTitle>
                  Add customer
                </CardTitle>

                <CardDescription className="mt-1 text-xs">
                  Add a customer to your AILegal
                  workspace.
                </CardDescription>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close"
              onClick={() =>
                setShowCreateModal(false)
              }
            >
              <X size={17} />
            </Button>
          </div>
        </CardHeader>

        {/* Form */}
        <form
          onSubmit={handleCreateCustomer}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <CardContent className="space-y-7 p-4 sm:p-6">
            {/* Customer Information */}
            <section>
              <div className="mb-4">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-1 rounded-full bg-primary" />

                  <h3 className="text-sm font-semibold text-text-primary">
                    Customer information
                  </h3>
                </div>

                <p className="mt-1.5 pl-3 text-xs leading-5 text-text-muted">
                  Add the customer's basic
                  contact details.
                </p>
              </div>

              <div className="space-y-4">
                <Input
                  label="Customer name"
                  name="name"
                  className="p-2"
                  value={
                    newCustomerData.name
                  }
                  onChange={(event) =>
                    updateField(
                      "name",
                      event.target.value
                    )
                  }
                  placeholder="e.g. Ama Mensah"
                  required
                  autoFocus
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Phone number"
                    name="phone"
                    className="p-2"
                    type="tel"
                    value={
                      newCustomerData.phone
                    }
                    onChange={(event) =>
                      updateField(
                        "phone",
                        event.target.value
                      )
                    }
                    placeholder="+233 24 123 4567"
                  />

                  <Input
                    label="Email address"
                    name="email"
                    type="email"
                    className="p-2"
                    value={
                      newCustomerData.email
                    }
                    onChange={(event) =>
                      updateField(
                        "email",
                        event.target.value
                      )
                    }
                    placeholder="customer@example.com"
                  />
                </div>

                <Input
                  label="Location"
                  name="location"
                  className="p-2"
                  value={
                    newCustomerData.location
                  }
                  onChange={(event) =>
                    updateField(
                      "location",
                      event.target.value
                    )
                  }
                  placeholder="e.g. Accra, Ghana"
                />
              </div>
            </section>

            {/* Customer Source */}
            <section className="border-t border-border-light pt-6">
              <div className="mb-4">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-1 rounded-full bg-primary" />

                  <h3 className="text-sm font-semibold text-text-primary">
                    Customer source
                  </h3>
                </div>

                <p className="mt-1.5 pl-3 text-xs leading-5 text-text-muted">
                  Select the channel where this
                  customer came from.
                </p>
              </div>

              <Select
                label="Primary channel"
                name="channel"
                className="p-2"
                value={
                  newCustomerData.channel
                }
                onChange={(event) =>
                  updateField(
                    "channel",
                    event.target.value
                  )
                }
                options={[
                  {
                    value: "Website",
                    label: "Website",
                  },
                  {
                    value: "WhatsApp",
                    label: "WhatsApp",
                  },
                  {
                    value: "Instagram",
                    label: "Instagram",
                  },
                  {
                    value: "Facebook",
                    label: "Facebook",
                  },
                  {
                    value: "Telegram",
                    label: "Telegram",
                  },
                ]}
              />

              <div className="mt-3 flex items-start gap-3 rounded-lg border border-primary/10 bg-primary/[0.04] px-3.5 py-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10">
                  <MessageCircle
                    size={14}
                    className="text-primary"
                  />
                </div>

                <div>
                  <p className="text-xs font-medium text-text-primary">
                    Channel tracking
                  </p>

                  <p className="mt-0.5 text-[11px] leading-5 text-text-muted">
                    AILegal uses this to
                    organize conversations
                    and customer activity by
                    channel.
                  </p>
                </div>
              </div>
            </section>

            {/* Internal Notes */}
            <section className="border-t border-border-light pt-6">
              <div className="mb-4">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-1 rounded-full bg-primary" />

                  <h3 className="text-sm font-semibold text-text-primary">
                    Internal notes
                  </h3>
                </div>

                <p className="mt-1.5 pl-3 text-xs leading-5 text-text-muted">
                  Keep useful information
                  about this customer for
                  you or your team.
                </p>
              </div>

              <Textarea
                label="Notes"
                name="notes"
                className="p-2"
                value={
                  newCustomerData.notes
                }
                onChange={(event) =>
                  updateField(
                    "notes",
                    event.target.value
                  )
                }
                rows={4}
                placeholder="e.g. Prefers WhatsApp, interested in new arrivals..."
              />

              <p className="mt-2 text-[11px] text-text-muted">
                Internal only â€” customers will
                not see these notes.
              </p>
            </section>
          </CardContent>

          {/* Footer */}
          <CardFooter className="flex shrink-0 flex-col gap-3 border-t border-border-light bg-surface-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="hidden text-[11px] text-text-muted sm:block">
              <span className="text-error">
                *
              </span>{" "}
              Required field
            </p>

            <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setShowCreateModal(false)
                }
                className="w-full sm:min-w-[100px] sm:w-auto"
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={
                  !newCustomerData.name.trim()
                }
                className="w-full sm:min-w-[150px] sm:w-auto"
              >
                <Plus size={16} />

                <span>
                  Create customer
                </span>
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

/* =========================================================
   EDIT CUSTOMER MODAL
======================================================== */

const EditCustomerModal = ({
  editing,
  setEditing,
  handleSaveEdit,
}) => {
  const updateField = (field, value) => {
    setEditing((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <Card className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden">
        {/* Modal Header */}
        <CardHeader className="shrink-0 border-b border-border-light pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Users size={18} />
              </div>

              <div className="min-w-0">
                <CardTitle>Edit customer</CardTitle>

                <CardDescription className="mt-1 text-xs">
                  Update contact details, status or
                  internal notes.
                </CardDescription>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close"
              onClick={() => setEditing(null)}
            >
              <X size={17} />
            </Button>
          </div>
        </CardHeader>

        {/* Form */}
        <form
          onSubmit={handleSaveEdit}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <CardContent className="space-y-6 p-4 sm:p-6">
            <div className="space-y-4">
              <Input
                label="Customer name"
                name="name"
                className="p-2"
                value={editing.name}
                onChange={(event) =>
                  updateField("name", event.target.value)
                }
                placeholder="e.g. Ama Mensah"
                required
                autoFocus
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Phone number"
                  name="phone"
                  type="tel"
                  className="p-2"
                  value={editing.phone}
                  onChange={(event) =>
                    updateField("phone", event.target.value)
                  }
                  placeholder="+233 24 123 4567"
                />

                <Input
                  label="Email address"
                  name="email"
                  type="email"
                  className="p-2"
                  value={editing.email}
                  onChange={(event) =>
                    updateField("email", event.target.value)
                  }
                  placeholder="customer@example.com"
                />
              </div>

              <Input
                label="Location"
                name="location"
                className="p-2"
                value={editing.location}
                onChange={(event) =>
                  updateField("location", event.target.value)
                }
                placeholder="e.g. Accra, Ghana"
              />

              <Select
                label="Status"
                name="status"
                className="p-2"
                value={editing.status}
                onChange={(event) =>
                  updateField("status", event.target.value)
                }
                options={[
                  { value: "New", label: "New" },
                  { value: "Active", label: "Active" },
                  { value: "Repeat", label: "Repeat" },
                  { value: "VIP", label: "VIP" },
                  { value: "At Risk", label: "At Risk" },
                ]}
              />

              <Textarea
                label="Internal notes"
                name="notes"
                className="p-2"
                value={editing.notes}
                onChange={(event) =>
                  updateField("notes", event.target.value)
                }
                rows={4}
                placeholder="e.g. Prefers WhatsApp, interested in new arrivals..."
              />

              <p className="text-[11px] text-text-muted">
                Internal only â€” customers will not see
                these notes.
              </p>
            </div>
          </CardContent>

          {/* Footer */}
          <CardFooter className="flex shrink-0 flex-col gap-3 border-t border-border-light bg-surface-muted/30 p-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
            <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditing(null)}
                className="w-full sm:min-w-[100px] sm:w-auto"
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={!editing.name.trim()}
                className="w-full sm:min-w-[150px] sm:w-auto"
              >
                <span>Save changes</span>
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

export default Customers;

