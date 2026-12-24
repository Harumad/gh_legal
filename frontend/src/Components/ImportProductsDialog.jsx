import { useState } from "react";
import { AlertCircle, CheckCircle2, Globe, Link2, RefreshCw } from "lucide-react";
import { Button, Checkbox, Dialog, Input, Label, Spinner } from "./ui";
import { api, resolveMediaUrl } from "../service/api";

export function ImportProductsDialog({ onClose, onImported, notify }) {
	const [url, setUrl] = useState("");
	const [maxProducts, setMaxProducts] = useState(20);
	const [defaultStock, setDefaultStock] = useState(10);
	const [updateExisting, setUpdateExisting] = useState(true);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState("");
	const [result, setResult] = useState(null);

	const handleSubmit = async (event) => {
		event.preventDefault();
		const trimmed = url.trim();
		if (!trimmed) {
			setError("Enter your website or product page address.");
			return;
		}
		setError("");
		setPending(true);
		try {
			const response = await api.products.importFromUrl({
				url: trimmed,
				maxProducts: Number(maxProducts) || 20,
				defaultStock: Number(defaultStock) || 0,
				updateExisting,
			});
			setResult(response);
			const count = (response.imported || 0) + (response.updated || 0);
			notify?.(
				"success",
				count
					? `${count} product${count === 1 ? "" : "s"} imported`
					: "Import finished"
			);
			onImported?.();
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "We couldn't import from that address."
			);
		} finally {
			setPending(false);
		}
	};

	const reset = () => {
		setResult(null);
		setUrl("");
		setError("");
	};

	return (
		<Dialog
			open
			title="Import from website"
			description="Copy products from your public website into your catalog."
			onClose={onClose}
		>
			{result ? (
				<div className="space-y-4">
					<div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
						{[
							["Imported", result.imported],
							["Updated", result.updated],
							["Skipped", result.skipped],
							["Failed", result.failed],
						].map(([label, value]) => (
							<div
								key={label}
								className="rounded-lg border border-border bg-muted/30 px-3 py-2"
							>
								<p className="text-[11px] uppercase tracking-wide text-muted-foreground">
									{label}
								</p>
								<p className="text-lg font-semibold">{value ?? 0}</p>
							</div>
						))}
					</div>

					{result.products?.length > 0 && (
						<div className="max-h-56 space-y-2 overflow-y-auto pr-1">
							{result.products.map((product) => (
								<div
									key={product.id}
									className="flex items-center gap-3 rounded-lg border border-border px-3 py-2"
								>
									{product.image ? (
										<img
											src={resolveMediaUrl(product.image)}
											alt=""
											className="h-9 w-9 rounded-md object-cover"
										/>
									) : (
										<div className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-muted-foreground">
											<Globe className="h-4 w-4" />
										</div>
									)}
									<div className="min-w-0 flex-1">
										<p className="truncate text-sm font-medium">{product.name}</p>
										<p className="text-xs text-muted-foreground">
											{product.currency} {Number(product.price || 0).toFixed(2)}
										</p>
									</div>
									{product.updated ? (
										<span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
											<RefreshCw className="h-3.5 w-3.5" /> Updated
										</span>
									) : (
										<span className="inline-flex items-center gap-1 text-xs text-emerald-600">
											<CheckCircle2 className="h-3.5 w-3.5" /> Added
										</span>
									)}
								</div>
							))}
						</div>
					)}

					{result.errors?.length > 0 && (
						<div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-xs text-warning">
							<AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
							<span>{result.errors.join(" ")}</span>
						</div>
					)}

					<div className="flex flex-wrap justify-end gap-2">
						<Button type="button" variant="outline" onClick={reset}>
							Import another page
						</Button>
						<Button type="button" onClick={onClose}>
							Done
						</Button>
					</div>
				</div>
			) : (
				<form onSubmit={handleSubmit} className="space-y-4">
					{error && (
						<div
							role="alert"
							className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
						>
							<AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
							<span>{error}</span>
						</div>
					)}

					<div className="space-y-1.5">
						<Label htmlFor="importUrl">Website or sitemap URL</Label>
						<Input
							id="importUrl"
							type="url"
							placeholder="https://yourstore.com/sitemap.xml"
							value={url}
							onChange={(event) => {
								setUrl(event.target.value);
								if (error) setError("");
							}}
							disabled={pending}
							autoFocus
							required
						/>
						<p className="text-xs leading-5 text-muted-foreground">
							Paste your shop, a category, a sitemap, a single product page or
							a Shopify products.json feed. We read public product data, copy
							the images and convert prices to your store currency.
						</p>
					</div>

					<div className="grid gap-3 sm:grid-cols-2">
						<div className="space-y-1.5">
							<Label htmlFor="maxProducts">Maximum products</Label>
							<Input
								id="maxProducts"
								type="number"
								min={1}
								max={50}
								value={maxProducts}
								onChange={(event) => setMaxProducts(event.target.value)}
								disabled={pending}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="defaultStock">Stock per product</Label>
							<Input
								id="defaultStock"
								type="number"
								min={0}
								value={defaultStock}
								onChange={(event) => setDefaultStock(event.target.value)}
								disabled={pending}
							/>
						</div>
					</div>

					<Checkbox
						id="updateExisting"
						checked={updateExisting}
						onChange={(event) => setUpdateExisting(event.target.checked)}
						disabled={pending}
						label="Update products that were already imported"
					/>

					<p className="text-xs leading-5 text-muted-foreground">
						Only public pages are read, and sites that block importers in
						robots.txt are skipped. Foreign prices are converted to GHS using a
						daily exchange rate. Review the imported prices and stock before
						going live.
					</p>

					<div className="flex flex-wrap justify-end gap-2">
						<Button type="button" variant="outline" onClick={onClose} disabled={pending}>
							Cancel
						</Button>
						<Button type="submit" disabled={pending || !url.trim()}>
							{pending ? (
								<span className="inline-flex items-center gap-2">
									<Spinner className="h-4 w-4" />
									Importing…
								</span>
							) : (
								<span className="inline-flex items-center gap-2">
									<Link2 className="h-4 w-4" />
									Import products
								</span>
							)}
						</Button>
					</div>
				</form>
			)}
		</Dialog>
	);
}

export default ImportProductsDialog;
