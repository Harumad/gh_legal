import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Plus, Save, Search, Trash2, X } from "lucide-react";
import {
  PageHeader,
  Button,
  Input,
  Label,
  Select,
  Textarea,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  Dialog,
  ConfirmDialog,
  useConfirm,
  PageLoader,
  Spinner,
  Pagination,
  toast,
} from "../Components/ui";
import { api } from "../service/api";
import { formatDateTime } from "../utils/format";

const PAGE_SIZE = 24;
const EMPTY_FORM = { title: "", category: "", content: "" };

const Knowledge = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const confirm = useConfirm();

  const load = useCallback(async () => {
    try {
      const data = await api.knowledge.list();
      setArticles(Array.isArray(data) ? data : []);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await api.knowledge.list();
        if (!alive) return;
        setArticles(Array.isArray(data) ? data : []);
        setError(false);
      } catch {
        if (alive) setError(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const retry = async () => {
    setLoading(true);
    await load();
  };

  const categories = useMemo(
    () => [...new Set(articles.map((a) => a.category).filter(Boolean))],
    [articles]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      const inText =
        !q ||
        (a.title || "").toLowerCase().includes(q) ||
        (a.content || "").toLowerCase().includes(q) ||
        (a.tags || []).some((t) => String(t).toLowerCase().includes(q));
      const inCategory = !category || a.category === category;
      return inText && inCategory;
    });
  }, [articles, search, category]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageDocs = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const onSearchChange = (v) => {
    setSearch(v);
    setPage(1);
  };

  const onCategoryChange = (v) => {
    setCategory(v);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Knowledge hub"
        description="Articles your AI agent can reference when answering customers."
      >
        <Button className="gap-1.5" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Add article
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search articles..."
            aria-label="Search knowledge"
            className="w-56 pl-9"
          />
        </div>
        <Select
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          options={[
            { value: "", label: "All categories" },
            ...categories.map((c) => ({ value: c, label: c })),
          ]}
          className="w-48"
          aria-label="Filter by category"
        />
      </div>

      {error && !loading ? (
        <ErrorState
          description="We couldn't load your knowledge base. Please try again."
          onRetry={retry}
        />
      ) : loading ? (
        <PageLoader label="Loading knowledge base" />
      ) : pageDocs.length === 0 ? (
        <EmptyState
          title="No articles"
          description="Add articles so your agent can answer from them."
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pageDocs.map((doc) => (
              <DocCard
                key={doc.id}
                doc={doc}
                onEdit={(d) => setSelected(d)}
                onChanged={load}
              />
            ))}
          </div>
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            total={filtered.length}
            onPageChange={(p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      )}

      {selected && (
        <DocDialog
          doc={selected}
          onClose={() => setSelected(null)}
          onChanged={load}
        />
      )}
      <CreateDocDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onChanged={load}
      />
      <ConfirmDialog {...confirm.props} />
    </div>
  );
};

function DocCard({ doc, onEdit, onChanged }) {
  const confirm = useConfirm();

  const remove = async () => {
    try {
      await api.knowledge.delete(doc.id);
      toast.success("Document deleted");
      onChanged?.();
    } catch (err) {
      toast.error(err?.message || "Failed to delete document");
    }
  };

  return (
    <>
      <Card className="flex flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ai-soft text-ai">
            <BookOpen className="h-[18px] w-[18px]" />
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => onEdit(doc)}
              aria-label="Edit document"
              title="Edit"
            >
              <Save className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive"
              onClick={() =>
                confirm.ask({
                  variant: "danger",
                  title: "Delete this document?",
                  description:
                    "It is removed from the AI\u2019s knowledge and it will stop using that information to answer customers. This cannot be undone.",
                  confirmLabel: "Delete document",
                  onConfirm: remove,
                })
              }
              aria-label="Delete document"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <h3 className="mt-3 font-semibold">{doc.title}</h3>
        <p className="text-xs text-muted-foreground">
          v{doc.version ?? 1} · Updated {formatDateTime(doc.updatedAt)}
        </p>
        <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
          {doc.content}
        </p>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
          <Badge variant="secondary">{doc.category}</Badge>
          {(doc.tags ?? []).map((t) => (
            <Badge key={t} variant="outline">
              {t}
            </Badge>
          ))}
        </div>
      </Card>
      <ConfirmDialog {...confirm.props} />
    </>
  );
}

function DocDialog({ doc, onClose, onChanged }) {
  const [form, setForm] = useState({
    title: doc.title,
    category: doc.category || "",
    content: doc.content,
    tags: doc.tags ?? [],
  });
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError("");
    try {
      await api.knowledge.update(doc.id, {
        title: form.title.trim(),
        category: form.category.trim(),
        content: form.content,
        tags: form.tags,
      });
      toast.success("Document saved");
      onClose();
      onChanged?.();
    } catch (err) {
      setSaveError(err?.message || "Failed to save document");
    } finally {
      setSaving(false);
    }
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) {
      setForm((f) => ({ ...f, tags: [...f.tags, t] }));
    }
    setTagInput("");
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Edit document"
      description={`v${doc.version ?? 1} · ${doc.id}`}
    >
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>Title</Label>
          <Input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Category</Label>
          <Input
            value={form.category}
            onChange={(e) =>
              setForm((f) => ({ ...f, category: e.target.value }))
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label>Content</Label>
          <Textarea
            value={form.content}
            onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
            rows={8}
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Tags</Label>
          <div className="flex flex-wrap gap-1.5">
            {form.tags.map((t) => (
              <Badge key={t} variant="outline" className="gap-1">
                {t}
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({ ...f, tags: f.tags.filter((x) => x !== t) }))
                  }
                  aria-label={`Remove tag ${t}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder="Add a tag..."
              className="flex-1"
            />
            <Button variant="outline" type="button" onClick={addTag}>
              Add
            </Button>
          </div>
        </div>
        {saveError && <p className="text-sm text-destructive">{saveError}</p>}
        <div className="flex gap-2">
          <Button
            className="flex-1 gap-1.5"
            onClick={save}
            disabled={saving || !form.title.trim() || !form.content.trim()}
          >
            {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}{" "}
            Save
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function CreateDocDialog({ open, onClose, onChanged }) {
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const create = async () => {
    if (creating) return;
    setCreating(true);
    setCreateError("");
    try {
      await api.knowledge.create({
        title: form.title.trim(),
        category: form.category.trim(),
        content: form.content,
      });
      toast.success("Document created");
      onClose();
      setForm({ ...EMPTY_FORM });
      onChanged?.();
    } catch (err) {
      setCreateError(err?.message || "Failed to create document");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add document"
      description="Give your agent something to reference."
    >
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>Title</Label>
          <Input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="e.g. Shipping policy"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Category</Label>
          <Input
            value={form.category}
            onChange={(e) =>
              setForm((f) => ({ ...f, category: e.target.value }))
            }
            placeholder="e.g. Delivery"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Content</Label>
          <Textarea
            value={form.content}
            onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
            rows={6}
            placeholder="Write the article body..."
          />
        </div>
        {createError && <p className="text-sm text-destructive">{createError}</p>}
        <Button
          className="w-full gap-1.5"
          disabled={!form.title.trim() || !form.content.trim() || creating}
          onClick={create}
        >
          {creating ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{" "}
          Create
        </Button>
      </div>
    </Dialog>
  );
}

export default Knowledge;
