# File Uploads, Multi-File Dropzones, Transfer Queues & File Trees

Production blueprints for drag-and-drop upload cards, multi-file batch uploaders with live previews, concurrency-bounded transfer queues, and accessible hierarchical file trees.

---

## 1. Accessible Drag-and-Drop Zone Architecture

Avoid common upload dropzone bugs (lost keyboard focus on `display: none` inputs, drag-leave flicker over child elements, and memory leaks from unrevoked blob URLs):

### 1.1 Zero-JS Focus Ring Forwarding via `:has()`
Never hide `<input type="file">` with `hidden` / `display: none` if keyboard users rely on it directly; use `sr-only` paired with CSS `:has()` on the dropzone container:
```html
<div
  data-dragging={isDragging || undefined}
  data-files={files.length > 0 || undefined}
  onKeyDown={(e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openFileDialog();
    }
  }}
  className="relative flex min-h-52 flex-col items-center not-data-[files]:justify-center
    overflow-hidden rounded-xl border border-dashed border-input p-4 transition-colors
    has-[input:focus]:border-ring has-[input:focus]:ring-[3px] has-[input:focus]:ring-ring/50
    data-[dragging=true]:border-primary data-[dragging=true]:bg-accent/50"
>
  <input {...getInputProps()} aria-label="Upload files" className="sr-only" />
</div>
```
- **Nested Drag-Leave Safety:** Track drag depth with a ref counter (`dragDepth += 1` on `dragenter`, `dragDepth -= 1` on `dragleave`, reset to `0` on `drop`) or ignore child targets (`if (e.currentTarget.contains(e.relatedTarget)) return`) so moving over the dropzone icon never flickers the dashed highlight.
- **Blob Preview Memory Hygiene:** Whenever calling `URL.createObjectURL(file)` for image thumbnails (`file.type.startsWith("image/")`), store the generated URL and call `URL.revokeObjectURL(url)` on file removal and component unmount.
- **Immediate Client Validation (`role="alert"`):** Enforce `maxFiles`, `maxSize` (e.g. `5 MB` or `50 MB`), and accepted MIME types synchronously on drop/select, surfacing the first violation inside `<div role="alert" className="flex items-center gap-1 text-destructive text-xs">`.

---

## 2. Single Card vs Multi-File Batch Layout

### 2.1 Upload Card with Split File-Type Badges (`FileUploadCard`)
- **Top Panel:** Icon avatar + title/subtitle + optional dismiss button + dashed dropzone (`JPEG, PNG, PDF, MP4 · up to 50 MB`) with a `pointer-events-none` visual `"Browse File"` button so clicking anywhere in the zone triggers the file dialog cleanly.
- **Bottom Panel (`border-t`):** Animated `<AnimatePresence>` list (`initial={{ opacity: 0, x: -20 }}`, `animate={{ opacity: 1, x: 0 }}`, `layout`) displaying:
  - Uppercase 3-char extension/MIME pill (`PDF`, `PNG`, `MP4`) in `w-10 h-10 rounded-md bg-muted`.
  - Truncated filename (`truncate max-w-[150px] sm:max-w-xs`) + live transferred bytes (`formatBytes(size * progress / 100) of formatBytes(size)`) + colored status (`Uploading…` / `Completed`).
  - Smooth compositor progress bar using `transform: translateX(-${100 - progress}%)` rather than mutating `width` where possible, plus cancel (`X`) during upload transitioning to delete (`Trash`) once complete.

### 2.2 Multi-File Batch Manager (`UploadMultipleFiles`)
- When `files.length > 0`, switch the dropzone header cleanly to `Files (N)` with compact inline `"Add files"` and `"Remove all"` controls so users can append additional batches without losing existing items.
- Mark active rows with `data-uploading="true"` and dim metadata gently via Tailwind's parent state selector (`in-data-[uploading=true]:opacity-50`) while displaying a thin `h-1.5` progress bar and `w-10 tabular-nums` percentage/error readout underneath.

---

## 3. Bounded-Concurrency Upload Queue (`UploadQueue`)

For multi-asset workflows (media libraries, backups, document batches), upgrade from fire-and-forget uploads to a deterministic queue manager:

### 3.1 Five-State Machine & Concurrency Scheduler
- **File States:** `"queued" | "uploading" | "paused" | "done" | "error"`.
- **Semantic Palette Map:**
  - `queued`: `text-muted-foreground` / `bg-muted-foreground/30`
  - `uploading`: `text-primary` / `bg-primary` + `motion-safe:animate-spin` loader icon
  - `paused`: `text-amber-600 dark:text-amber-400` / `bg-amber-500`
  - `done`: `text-emerald-600 dark:text-emerald-400` / `bg-emerald-500`
  - `error`: `text-rose-600 dark:text-rose-400` / `bg-rose-500`
- **Concurrency Cap (`concurrency = 2`):** Count currently `"uploading"` jobs; promote `"queued"` items to `"uploading"` only while `active < Math.max(1, concurrency)`.
- **Byte-Weighted Overall Progress (Not Count-Weighted):**
  ```ts
  const totalBytes = files.reduce((s, f) => s + Math.max(0, f.size), 0);
  const uploadedBytes = files.reduce(
    (s, f) => s + Math.max(0, f.size) * (Math.min(100, f.progress) / 100),
    0
  );
  const percent = totalBytes > 0 ? Math.round((uploadedBytes / totalBytes) * 100) : 0;
  ```
  Weighting by bytes prevents a 10 KB config file from jumping the progress bar to 50% alongside a 500 MB video.
- **Full Accessibility & Batch Recovery Controls:**
  - Container attributes: `data-slot="upload-queue"`, `data-state="idle | uploading | complete"`, `aria-busy={isUploading}`.
  - Overall bar: `role="progressbar"`, `aria-label="Overall upload progress"`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow={percent}`, `aria-valuetext={`${percent}% (${done} of ${total} files)`}`.
  - Polite `aria-live="polite" aria-atomic="true"` `sr-only` announcer firing concise milestone messages (`"All 5 files uploaded."`, `"Retrying report.pdf."`, `"Cleared 3 completed files."`).
  - Provide atomic controls: per-row **Pause/Resume**, **Retry**, **Remove**, plus queue-level **Retry All Failed** (when `errorCount > 0`) and **Clear Completed**.
- **Human-Readable File Size Formatting:**
  ```ts
  export function formatBytes(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const exp = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    const val = bytes / Math.pow(1024, exp);
    return `${val.toFixed(val >= 10 || exp === 0 ? 0 : 1)} ${units[exp]}`;
  }
  ```

---

## 4. Accessible Hierarchical File Tree Explorer

- **Recursive Tree Structure (`FileTree` + `TreeEntry`):**
  - Render folders with `aria-expanded={isOpen}`, rotating chevron icon (`transition-transform duration-150`), and folder open/closed icon states.
  - Render leaf files with `aria-selected={isHighlighted}`, subtle colored or monochrome extension icons (`.tsx`, `.ts`, `.json`, `.css`, `.md`, `.env`), and active-path row highlight (`highlight={["src/app/page.tsx"]}`).
  - Maintain crisp left indentation guides (`border-s border-border/60`) using CSS logical properties so RTL layouts mirror cleanly without broken tree lines.
