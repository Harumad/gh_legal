import { useState } from "react";
import { BookOpen, CheckCircle2, FileUp, ShieldCheck } from "lucide-react";
import {
  Button,
  Card,
  Dialog,
  Input,
  Label,
  Select,
  Spinner,
  Textarea,
  toast,
} from "../../Components/ui";
import {
  useCreateLegalSource,
  useDeprecateLegalSource,
  useIngestLegalSource,
  useLegalSourcesAdmin,
  useLegalSourceChunks,
  usePublishLegalSource,
  useSeedLegalSources,
} from "../../hooks/useLegalKnowledge";

const emptySource = {
  title: "",
  citation: "",
  instrumentType: "court_rules",
  jurisdiction: "Ghana",
  amendment: "",
  effectiveDate: "",
  officialSource: "",
  officialUrl: "",
  notes: "",
};

const statusClasses = {
  draft: "bg-muted text-muted-foreground",
  ingested: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  published: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  deprecated: "bg-destructive/10 text-destructive",
};

function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${statusClasses[status] || statusClasses.draft}`}>
      {status}
    </span>
  );
}

const LegalSourcesAdmin = () => {
  const sources = useLegalSourcesAdmin();
  const seed = useSeedLegalSources();
  const create = useCreateLegalSource();
  const ingest = useIngestLegalSource();
  const publish = usePublishLegalSource();
  const deprecate = useDeprecateLegalSource();

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(emptySource);
  const [ingestSource, setIngestSource] = useState(null);
  const [ingestText, setIngestText] = useState("");
  const [ingestFile, setIngestFile] = useState(null);
  const [previewSource, setPreviewSource] = useState(null);
  const chunks = useLegalSourceChunks(previewSource?.id || null);

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const handleCreate = () => {
    create.mutate(form, {
      onSuccess: () => {
        setForm(emptySource);
        setCreateOpen(false);
        toast.success("Legal source created");
      },
      onError: (error) => toast.error(error.message || "The legal source could not be created."),
    });
  };

  const handleSeed = () => {
    seed.mutate(undefined, {
      onSuccess: (result) => toast.success(`${result.created} reference sources added`),
      onError: (error) => toast.error(error.message || "The reference catalogue could not be seeded."),
    });
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIngestFile(null);
    if (/\.pdf$/i.test(file.name)) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
      });
      setIngestFile({ fileName: file.name, contentBase64: btoa(binary) });
      setIngestText("");
      toast.info("PDF attached. Selectable text will be extracted during ingestion.");
      event.target.value = "";
      return;
    }
    if (!/\.(txt|md|csv)$/i.test(file.name)) {
      toast.error("Use a PDF with selectable text, or a .txt, .md or .csv text export.");
      event.target.value = "";
      return;
    }
    setIngestText(await file.text());
    event.target.value = "";
  };

  const handleIngest = () => {
    if (!ingestSource) return;
    ingest.mutate(
      {
        id: ingestSource.id,
        text: ingestFile ? "" : ingestText,
        fileName: ingestFile?.fileName || "",
        contentBase64: ingestFile?.contentBase64 || "",
      },
      {
        onSuccess: (result) => {
          toast.success(`${result.chunkCount} provisions indexed`);
          setIngestSource(null);
          setIngestText("");
          setIngestFile(null);
        },
        onError: (error) => toast.error(error.message || "The source could not be ingested."),
      }
    );
  };

  const handlePublish = (source) => {
    publish.mutate(source.id, {
      onSuccess: () => toast.success(`${source.title} published`),
      onError: (error) => toast.error(error.message || "The source could not be published."),
    });
  };

  const handleDeprecate = (source) => {
    deprecate.mutate(source.id, {
      onSuccess: () => toast.success(`${source.title} deprecated`),
      onError: (error) => toast.error(error.message || "The source could not be deprecated."),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Ghana legal sources</h2>
          <p className="text-sm text-muted-foreground">
            Ingest authoritative text, review indexed provisions, then publish for workspace retrieval.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleSeed} disabled={seed.isPending}>
            {seed.isPending ? <Spinner className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
            Seed catalogue
          </Button>
          <Button onClick={() => setCreateOpen(true)}>Add source</Button>
        </div>
      </div>

      <Card className="border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-900 dark:text-amber-200">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Platform-controlled source registry. Only published sources are retrieved by the assistant.
            Verify amendments and official publication before publishing.
          </p>
        </div>
      </Card>

      {sources.isLoading && (
        <Card className="flex items-center justify-center p-10">
          <Spinner className="h-5 w-5" />
        </Card>
      )}

      {sources.error && (
        <Card className="p-6 text-sm text-destructive">
          {sources.error.message || "Legal sources could not be loaded."}
        </Card>
      )}

      {sources.data && sources.data.length === 0 && (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          No legal sources yet. Seed the Ghana catalogue or add a source manually.
        </Card>
      )}

      {sources.data?.length > 0 && (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-5 py-3">Source</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Version</th>
                  <th className="px-5 py-3">Chunks</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sources.data.map((source) => (
                  <tr key={source.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="px-5 py-3">
                      <div className="font-medium">{source.title}</div>
                      <div className="text-xs text-muted-foreground">{source.citation || source.instrumentType}</div>
                    </td>
                    <td className="px-5 py-3"><StatusBadge status={source.status} /></td>
                    <td className="px-5 py-3">{source.version}</td>
                    <td className="px-5 py-3">{source.chunkCount}</td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setIngestSource(source)}
                        >
                          <FileUp className="h-3.5 w-3.5" /> Ingest
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setPreviewSource(source)}
                          disabled={!source.chunkCount}
                        >
                          Preview
                        </Button>
                        {source.status !== "published" && (
                          <Button size="sm" onClick={() => handlePublish(source)} disabled={!source.chunkCount}>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Publish
                          </Button>
                        )}
                        {source.status === "published" && (
                          <Button size="sm" variant="destructive" onClick={() => handleDeprecate(source)}>
                            Deprecate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Add legal source" description="Register an official Ghana legal instrument before uploading its text.">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="source-title">Title</Label>
            <Input id="source-title" value={form.title} onChange={(event) => setField("title", event.target.value)} />
          </div>
          <div>
            <Label htmlFor="source-citation">Citation</Label>
            <Input id="source-citation" value={form.citation} onChange={(event) => setField("citation", event.target.value)} />
          </div>
          <div>
            <Label htmlFor="source-type">Instrument type</Label>
            <Select
              id="source-type"
              value={form.instrumentType}
              onChange={(event) => setField("instrumentType", event.target.value)}
              options={[
                { value: "constitution", label: "Constitution" },
                { value: "statute", label: "Statute" },
                { value: "court_rules", label: "Court rules" },
                { value: "regulation", label: "Regulation" },
                { value: "practice_direction", label: "Practice direction" },
              ]}
            />
          </div>
          <div>
            <Label htmlFor="source-amendment">Amendment status</Label>
            <Input id="source-amendment" value={form.amendment} onChange={(event) => setField("amendment", event.target.value)} />
          </div>
          <div>
            <Label htmlFor="source-date">Effective date</Label>
            <Input id="source-date" value={form.effectiveDate} onChange={(event) => setField("effectiveDate", event.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="source-official">Official source</Label>
            <Input id="source-official" value={form.officialSource} onChange={(event) => setField("officialSource", event.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="source-url">Official URL</Label>
            <Input id="source-url" value={form.officialUrl} onChange={(event) => setField("officialUrl", event.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="source-notes">Notes</Label>
            <Textarea id="source-notes" rows={3} value={form.notes} onChange={(event) => setField("notes", event.target.value)} />
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate} disabled={!form.title.trim() || create.isPending}>
            {create.isPending && <Spinner className="h-4 w-4" />} Create source
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(ingestSource)}
        onClose={() => setIngestSource(null)}
        title={`Ingest ${ingestSource?.title || ""}`}
        description="Upload a PDF with selectable text, paste authoritative text, or load a UTF-8 text export. Provisions are split by Article, Section, Order, Rule and Chapter."
        className="max-w-3xl"
      >
        <div className="space-y-3">
          <Input type="file" accept=".pdf,.txt,.md,.csv,application/pdf,text/plain" onChange={handleFile} />
          {ingestFile && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
              <FileUp className="h-3.5 w-3.5" />
              <span className="flex-1 truncate">{ingestFile.fileName}</span>
              <button type="button" className="text-muted-foreground hover:text-destructive" onClick={() => setIngestFile(null)}>
                Remove
              </button>
            </div>
          )}
          <Textarea
            rows={16}
            value={ingestText}
            onChange={(event) => setIngestText(event.target.value)}
            placeholder="ARTICLE 1\n..."
          />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setIngestSource(null)}>Cancel</Button>
          <Button onClick={handleIngest} disabled={(!ingestFile && ingestText.trim().length < 20) || ingest.isPending}>
            {ingest.isPending && <Spinner className="h-4 w-4" />} Index provisions
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(previewSource)}
        onClose={() => setPreviewSource(null)}
        title={`Indexed provisions — ${previewSource?.title || ""}`}
        description="Review how the source was split before publishing."
        className="max-w-3xl"
      >
        {chunks.isLoading && <Spinner className="h-5 w-5" />}
        {chunks.data?.length === 0 && <p className="text-sm text-muted-foreground">No indexed provisions.</p>}
        <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
          {chunks.data?.map((chunk) => (
            <div key={chunk.id} className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="font-semibold">{chunk.provision}</span>
                <span>{chunk.status} · v{chunk.version}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm">{chunk.text}</p>
            </div>
          ))}
        </div>
      </Dialog>
    </div>
  );
};

export default LegalSourcesAdmin;
