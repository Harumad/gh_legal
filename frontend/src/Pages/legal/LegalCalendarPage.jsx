import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Gavel,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "../../Components/ui";
import {
  useLegalClients,
  useLegalEvents,
  useLegalMatters,
  useLegalMutation,
} from "../../hooks/useLegalData";

const pad = (value) => String(value).padStart(2, "0");

const dateKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const fromTimestamp = (value) => {
  const date = new Date(Number(value) * 1000);
  return Number.isNaN(date.getTime()) ? null : date;
};

const timestampFromLocal = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : Math.floor(date.getTime() / 1000);
};

const timeValue = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

const timestampDateKey = (value) => {
  const date = fromTimestamp(value);
  return date ? dateKey(date) : "";
};

const formatTime = (value) => {
  const date = fromTimestamp(value);
  return date ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
};

const formatDate = (value) => {
  const date = fromTimestamp(value);
  return date
    ? date.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    : "—";
};

const formatDateTime = (value) => {
  const date = fromTimestamp(value);
  if (!date) return "—";
  return `${date.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })} · ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
};

const titleCase = (value) =>
  String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const eventTypes = ["hearing", "deadline", "filing", "meeting", "other"];
const outcomes = [
  "",
  "Hearing held",
  "Adjourned",
  "Ruling delivered",
  "Judgment delivered",
  "Directions given",
  "Settlement",
  "No sitting",
  "Other",
];

const reminderOptions = [
  { value: 0, label: "No reminder" },
  { value: 60, label: "1 hour before" },
  { value: 180, label: "3 hours before" },
  { value: 1440, label: "1 day before" },
  { value: 2880, label: "2 days before" },
  { value: 10080, label: "1 week before" },
];

const eventTone = (event) => {
  const outcome = String(event.outcome || "").toLowerCase();
  if (outcome.includes("adjourn") || outcome.includes("no sitting")) return "amber";
  if (outcome.includes("judgment") || outcome.includes("judgement") || outcome.includes("ruling") || outcome.includes("settle")) {
    return "green";
  }
  if (outcome.includes("dismiss")) return "red";
  return {
    hearing: "blue",
    deadline: "amber",
    filing: "purple",
    meeting: "teal",
    other: "slate",
  }[event.eventType] || "blue";
};

const blankForm = (key) => ({
  title: "",
  eventType: "hearing",
  court: "",
  matterId: "",
  clientId: "",
  date: key || dateKey(new Date()),
  startTime: "09:00",
  endTime: "",
  location: "",
  outcome: "",
  reason: "",
  directions: "",
  nextCourtDate: "",
  reminderMinutes: 1440,
  notes: "",
});

const eventDetailText = (event) =>
  [
    event.title,
    `${formatDateTime(event.startAt)}${event.court ? ` · ${event.court}` : ""}`,
    event.outcome ? `Outcome: ${event.outcome}` : "",
    event.reason ? `Reason: ${event.reason}` : "",
    event.directions ? `Directions: ${event.directions}` : "",
    event.nextCourtDate ? `Next court date: ${formatDate(event.nextCourtDate)}` : "",
    event.notes ? `Notes: ${event.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

const LegalCalendarPage = () => {
  const eventsQuery = useLegalEvents({ limit: 500 });
  const mattersQuery = useLegalMatters({ limit: 500 });
  const clientsQuery = useLegalClients({ limit: 500 });
  const mutation = useLegalMutation("events");
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedDateKey = useMemo(() => {
    const requested = searchParams.get("date");
    if (!requested || !/^\d{4}-\d{2}-\d{2}$/.test(requested)) return "";
    const requestedDate = new Date(`${requested}T00:00:00`);
    return Number.isNaN(requestedDate.getTime()) ? "" : requested;
  }, [searchParams]);
  const [viewMonth, setViewMonth] = useState(() => {
    if (requestedDateKey) {
      const requestedDate = new Date(`${requestedDateKey}T00:00:00`);
      return new Date(requestedDate.getFullYear(), requestedDate.getMonth(), 1);
    }
    return new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  });
  const [formOpen, setFormOpen] = useState(Boolean(requestedDateKey));
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => blankForm(requestedDateKey || dateKey(new Date())));
  const [search, setSearch] = useState("");
  const [nowSeconds] = useState(() => Date.now() / 1000);

  useEffect(() => {
    if (requestedDateKey) setSearchParams({}, { replace: true });
  }, [requestedDateKey, setSearchParams]);

  const events = useMemo(
    () => (eventsQuery.data || []).slice().sort((a, b) => Number(a.startAt || 0) - Number(b.startAt || 0)),
    [eventsQuery.data]
  );
  const matters = mattersQuery.data || [];
  const clients = clientsQuery.data || [];

  const eventsByDate = useMemo(() => {
    const grouped = new Map();
    events.forEach((event) => {
      const date = fromTimestamp(event.startAt);
      if (!date) return;
      const key = dateKey(date);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(event);
    });
    return grouped;
  }, [events]);

  const monthEvents = useMemo(
    () =>
      events.filter((event) => {
        const date = fromTimestamp(event.startAt);
        return date && date.getFullYear() === viewMonth.getFullYear() && date.getMonth() === viewMonth.getMonth();
      }),
    [events, viewMonth]
  );

  const upcomingCount = useMemo(
    () => events.filter((event) => Number(event.startAt || 0) >= nowSeconds).length,
    [events, nowSeconds]
  );

  const adjournedCount = monthEvents.filter((event) => String(event.outcome || "").toLowerCase().includes("adjourn")).length;
  const decisionCount = monthEvents.filter((event) => eventTone(event) === "green").length;

  const filteredEvents = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return events;
    return events.filter((event) =>
      `${event.title} ${event.court} ${event.outcome} ${event.reason} ${event.directions} ${event.notes}`
        .toLowerCase()
        .includes(needle)
    );
  }, [events, search]);

  const calendarDays = useMemo(() => {
    const first = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [viewMonth]);

  const changeMonth = (offset) => {
    setViewMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  };

  const openCreate = (key) => {
    setEditing(null);
    setForm(blankForm(key));
    setFormOpen(true);
  };

  const openEdit = (event) => {
    const start = fromTimestamp(event.startAt);
    if (!start) return;
    setEditing(event);
    setForm({
      title: event.title || "",
      eventType: event.eventType || "hearing",
      court: event.court || "",
      matterId: event.matterId || "",
      clientId: event.clientId || "",
      date: dateKey(start),
      startTime: timeValue(start),
      endTime: event.endAt ? timeValue(fromTimestamp(event.endAt) || start) : "",
      location: event.location || "",
      outcome: event.outcome || "",
      reason: event.reason || "",
      directions: event.directions || "",
      nextCourtDate: timestampDateKey(event.nextCourtDate),
      reminderMinutes: event.reminderMinutes ?? 1440,
      notes: event.notes || "",
    });
    setFormOpen(true);
  };

  const selectMatter = (matterId) => {
    const matter = matters.find((item) => item.id === matterId);
    setForm((current) => ({
      ...current,
      matterId,
      clientId: current.clientId || matter?.clientId || "",
      court: current.court || matter?.court || "",
      title: current.title || (matter ? `Court attendance — ${matter.title}` : ""),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      toast.error("Enter a title for the court date entry.");
      return;
    }
    const startAt = timestampFromLocal(`${form.date}T${form.startTime || "09:00"}`);
    if (!startAt) {
      toast.error("Enter a valid court date.");
      return;
    }
    const payload = {
      title: form.title.trim(),
      eventType: form.eventType,
      court: form.court,
      matterId: form.matterId,
      clientId: form.clientId,
      startAt,
      endAt: form.endTime ? timestampFromLocal(`${form.date}T${form.endTime}`) : null,
      location: form.location,
      outcome: form.outcome,
      reason: form.reason,
      directions: form.directions,
      nextCourtDate: form.nextCourtDate ? timestampFromLocal(`${form.nextCourtDate}T09:00`) : null,
      reminderMinutes: Number(form.reminderMinutes || 0),
      notes: form.notes,
    };
    try {
      if (editing) {
        await mutation.mutateAsync({ id: editing.id, data: payload, method: "update" });
        toast.success("Court diary entry updated.");
      } else {
        await mutation.mutateAsync({ data: payload, method: "create" });
        toast.success("Court diary entry saved to the matter docket.");
      }
      setFormOpen(false);
    } catch {
      toast.error("The court diary entry could not be saved.");
    }
  };

  const handleDelete = async () => {
    if (!editing) return;
    if (!window.confirm(`Delete the entry "${editing.title}"?`)) return;
    try {
      await mutation.mutateAsync({ id: editing.id, method: "delete" });
      toast.success("Court diary entry removed.");
      setFormOpen(false);
    } catch {
      toast.error("The entry could not be removed.");
    }
  };

  return (
    <div className="legal-module">
      <section className="legal-module-header">
        <div>
          <div className="legal-module-kicker">Court diary</div>
          <h1 className="legal-module-title">Court Calendar</h1>
          <p className="legal-module-description">
            Click a date to record the court outcome, adjournment reason, directions and the next court date. Entries linked to a matter also appear in the client docket.
          </p>
          <div className="legal-module-actions">
            <Link className="legal-action" to="/dashboard">
              <ArrowLeft size={13} /> Back to dashboard
            </Link>
            <button type="button" className="legal-promo-button" onClick={() => openCreate(dateKey(new Date()))}>
              <Plus size={14} /> New court entry
            </button>
          </div>
        </div>
      </section>

      <div className="legal-summary-strip">
        {[
          { label: "Upcoming", value: upcomingCount },
          { label: "This month", value: monthEvents.length },
          { label: "Adjourned", value: adjournedCount },
          { label: "Decisions", value: decisionCount },
        ].map((item) => (
          <div className="legal-summary-tile" key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>

      <section className="legal-card legal-booking-calendar">
        <div className="legal-card-header legal-booking-calendar-header">
          <div>
            <h2 className="legal-card-title">
              {viewMonth.toLocaleDateString([], { month: "long", year: "numeric" })}
            </h2>
            <span className="legal-card-link"><CalendarDays size={12} /> Click a date to make an entry</span>
          </div>
          <div className="legal-module-actions">
            <button type="button" className="legal-icon-button" aria-label="Previous month" onClick={() => changeMonth(-1)}>
              <ChevronLeft size={17} />
            </button>
            <button type="button" className="legal-action" onClick={() => setViewMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
              Today
            </button>
            <button type="button" className="legal-icon-button" aria-label="Next month" onClick={() => changeMonth(1)}>
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
        <div className="legal-card-body">
          <div className="legal-booking-weekdays">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="legal-booking-grid">
            {calendarDays.map((day) => {
              const key = dateKey(day);
              const dayEvents = eventsByDate.get(key) || [];
              const inMonth = day.getMonth() === viewMonth.getMonth();
              const isToday = key === dateKey(new Date());
              return (
                <div
                  key={key}
                  role="button"
                  tabIndex={0}
                  className={`legal-booking-cell ${inMonth ? "" : "outside"} ${isToday ? "today" : ""}`}
                  onClick={() => openCreate(key)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openCreate(key);
                    }
                  }}
                >
                  <div className="legal-booking-date-row">
                    <span className="legal-booking-date">{day.getDate()}</span>
                    {dayEvents.length > 0 && <span className="legal-booking-count">{dayEvents.length}</span>}
                  </div>
                  <div className="legal-booking-events">
                    {dayEvents.slice(0, 3).map((event) => (
                      <button
                        key={event.id}
                        type="button"
                        className={`legal-booking-pill legal-calendar-tone-${eventTone(event)}`}
                        title={eventDetailText(event)}
                        onClick={(clickEvent) => {
                          clickEvent.stopPropagation();
                          openEdit(event);
                        }}
                      >
                        <span>{formatTime(event.startAt)}</span>
                        <strong>{event.title}</strong>
                      </button>
                    ))}
                    {dayEvents.length > 3 && <span className="legal-booking-more">+{dayEvents.length - 3} more</span>}
                  </div>
                  {dayEvents.length > 0 && (
                    <div className="legal-calendar-hover-card" role="tooltip">
                      <strong>{day.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</strong>
                      {dayEvents.map((event) => (
                        <div className="legal-calendar-hover-entry" key={event.id}>
                          <span className={`legal-calendar-hover-dot legal-calendar-tone-${eventTone(event)}`} />
                          <div>
                            <b>{formatTime(event.startAt)} · {event.title}</b>
                            {event.court && <small>{event.court}</small>}
                            {event.outcome && <small>Outcome: {event.outcome}</small>}
                            {event.reason && <small>Reason: {event.reason}</small>}
                            {event.directions && <small>Directions: {event.directions}</small>}
                            {event.nextCourtDate && <small>Next date: {formatDate(event.nextCourtDate)}</small>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="legal-booking-legend">
            <span><i className="legal-calendar-tone-blue" /> Hearing</span>
            <span><i className="legal-calendar-tone-amber" /> Deadline / adjourned</span>
            <span><i className="legal-calendar-tone-purple" /> Filing</span>
            <span><i className="legal-calendar-tone-teal" /> Meeting</span>
            <span><i className="legal-calendar-tone-green" /> Decision</span>
          </div>
        </div>
      </section>

      <section className="legal-card">
        <div className="legal-manager-toolbar">
          <div className="legal-manager-search">
            <Search size={15} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search diary entries, outcomes or directions…"
              aria-label="Search court diary"
            />
          </div>
          <div className="legal-module-actions">
            <button type="button" className="legal-promo-button" onClick={() => openCreate(dateKey(new Date()))}>
              <Plus size={14} /> New entry
            </button>
          </div>
        </div>
        <div className="legal-card-body">
          {eventsQuery.isLoading && <div className="legal-empty">Loading court diary…</div>}
          {eventsQuery.isError && (
            <div className="legal-demo-notice">Live court diary entries are unavailable. Confirm the API is running.</div>
          )}
          {!eventsQuery.isLoading && filteredEvents.length === 0 && (
            <div className="legal-empty">No court diary entries yet. Click a date above to make the first entry.</div>
          )}
          {filteredEvents.map((event) => {
            const matter = matters.find((item) => item.id === event.matterId);
            const client = clients.find((item) => item.id === event.clientId) || clients.find((item) => item.id === matter?.clientId);
            return (
              <div className="legal-manager-row" key={event.id}>
                <div className="legal-manager-values">
                  <div className="legal-manager-value">
                    <span>Court date</span>
                    <strong>{formatDateTime(event.startAt)}</strong>
                  </div>
                  <div className="legal-manager-value">
                    <span>Entry</span>
                    <strong>{event.title}</strong>
                  </div>
                  <div className="legal-manager-value">
                    <span>Matter / client</span>
                    <strong>{matter?.title || "Unlinked matter"}{client ? ` · ${client.name}` : ""}</strong>
                  </div>
                  <div className="legal-manager-value">
                    <span>Outcome</span>
                    <strong>{event.outcome || "Pending"}</strong>
                  </div>
                  <div className="legal-manager-value">
                    <span>Next date</span>
                    <strong>{event.nextCourtDate ? formatDate(event.nextCourtDate) : "—"}</strong>
                  </div>
                  {event.reminderMinutes > 0 && (
                    <div className="legal-manager-value">
                      <span>Reminder</span>
                      <strong><Bell size={12} /> {reminderOptions.find((item) => item.value === Number(event.reminderMinutes))?.label || `${event.reminderMinutes} minutes before`}</strong>
                    </div>
                  )}
                </div>
                <div className="legal-manager-flags">
                  <span className={`legal-file-badge legal-tone-${eventTone(event)}`}>
                    {titleCase(event.eventType)}
                  </span>
                  {matter && (
                    <Link className="legal-icon-button" to={`/dashboard/cases/${encodeURIComponent(matter.id)}`} aria-label="Open matter docket">
                      <Gavel size={15} />
                    </Link>
                  )}
                  <button type="button" className="legal-icon-button" aria-label="Edit court entry" onClick={() => openEdit(event)}>
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="legal-icon-button"
                    aria-label="Delete court entry"
                    onClick={async () => {
                      if (!window.confirm(`Delete the entry "${event.title}"?`)) return;
                      try {
                        await mutation.mutateAsync({ id: event.id, method: "delete" });
                        toast.success("Court diary entry removed.");
                      } catch {
                        toast.error("The entry could not be removed.");
                      }
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {formOpen && (
        <div className="legal-modal-backdrop" onMouseDown={() => setFormOpen(false)}>
          <form className="legal-modal legal-calendar-modal" onSubmit={handleSubmit} onMouseDown={(event) => event.stopPropagation()}>
            <div className="legal-modal-title">{editing ? "Court diary entry" : "New court diary entry"}</div>
            <div className="legal-calendar-form-grid">
              <label className="legal-field">
                <span>Title</span>
                <input
                  value={form.title}
                  onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Hearing, ruling, mention or filing"
                  required
                />
              </label>
              <label className="legal-field">
                <span>Type</span>
                <select value={form.eventType} onChange={(event) => setForm((current) => ({ ...current, eventType: event.target.value }))}>
                  {eventTypes.map((value) => <option key={value} value={value}>{titleCase(value)}</option>)}
                </select>
              </label>
              <label className="legal-field">
                <span>Matter</span>
                <select value={form.matterId} onChange={(event) => selectMatter(event.target.value)}>
                  <option value="">No linked matter</option>
                  {matters.map((matter) => (
                    <option key={matter.id} value={matter.id}>{matter.title}</option>
                  ))}
                </select>
              </label>
              <label className="legal-field">
                <span>Client</span>
                <select value={form.clientId} onChange={(event) => setForm((current) => ({ ...current, clientId: event.target.value }))}>
                  <option value="">No linked client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>{client.name}</option>
                  ))}
                </select>
              </label>
              <label className="legal-field">
                <span>Court date</span>
                <input type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} required />
              </label>
              <label className="legal-field">
                <span>Court</span>
                <input value={form.court} onChange={(event) => setForm((current) => ({ ...current, court: event.target.value }))} placeholder="Court and registry" />
              </label>
              <label className="legal-field">
                <span>Start time</span>
                <input type="time" value={form.startTime} onChange={(event) => setForm((current) => ({ ...current, startTime: event.target.value }))} />
              </label>
              <label className="legal-field">
                <span>End time</span>
                <input type="time" value={form.endTime} onChange={(event) => setForm((current) => ({ ...current, endTime: event.target.value }))} />
              </label>
              <label className="legal-field">
                <span>Location</span>
                <input value={form.location} onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} />
              </label>
              <label className="legal-field">
                <span>Outcome</span>
                <select value={form.outcome} onChange={(event) => setForm((current) => ({ ...current, outcome: event.target.value }))}>
                  {outcomes.map((value) => <option key={value || "pending"} value={value}>{value || "Pending / not yet recorded"}</option>)}
                </select>
              </label>
              <label className="legal-field">
                <span>Next court date</span>
                <input type="date" value={form.nextCourtDate} onChange={(event) => setForm((current) => ({ ...current, nextCourtDate: event.target.value }))} />
              </label>
              <label className="legal-field">
                <span>Reminder</span>
                <select value={form.reminderMinutes} onChange={(event) => setForm((current) => ({ ...current, reminderMinutes: Number(event.target.value) }))}>
                  {reminderOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </label>
              <label className="legal-field legal-calendar-field-wide">
                <span>Reason / decision</span>
                <textarea
                  value={form.reason}
                  onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
                  placeholder="Reason for adjournment, the decision taken, or the court's observation"
                />
              </label>
              <label className="legal-field legal-calendar-field-wide">
                <span>Directions / next step</span>
                <textarea
                  value={form.directions}
                  onChange={(event) => setForm((current) => ({ ...current, directions: event.target.value }))}
                  placeholder="e.g. Counsel to make the witness available for trial on the next court date"
                />
              </label>
              <label className="legal-field legal-calendar-field-wide">
                <span>Notes</span>
                <textarea value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
              </label>
            </div>
            {form.reminderMinutes > 0 && (
              <div className="legal-calendar-reminder">
                <Bell size={13} /> Reminder set for {reminderOptions.find((item) => item.value === Number(form.reminderMinutes))?.label.toLowerCase()}.
              </div>
            )}
            <div className="legal-modal-actions">
              {editing && (
                <button type="button" className="legal-action legal-danger-action" onClick={handleDelete} disabled={mutation.isPending}>
                  <Trash2 size={13} /> Delete
                </button>
              )}
              <button type="button" className="legal-action" onClick={() => setFormOpen(false)}>Cancel</button>
              <button type="submit" className="legal-promo-button" disabled={mutation.isPending}>
                <Clock3 size={13} /> Save entry
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default LegalCalendarPage;
