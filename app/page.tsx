"use client";

import { useMemo, useRef, useState } from "react";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function HomePage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");

  const canMerge = files.length > 1 && !busy;

  const totalSize = useMemo(() => files.reduce((sum, file) => sum + file.size, 0), [files]);

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const picked = Array.from(list).filter((file) => file.type === "application/pdf");
    if (!picked.length) {
      setError("Please add PDF files only.");
      return;
    }
    setError("");
    setDownloadUrl("");
    setFiles((prev) => [...prev, ...picked]);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= files.length) return;
    const next = [...files];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setFiles(next);
  };

  const removeItem = (index: number) => {
    const next = files.filter((_, i) => i !== index);
    setFiles(next);
    setDownloadUrl("");
  };

  const mergePdfs = async () => {
    if (!canMerge) return;
    setBusy(true);
    setError("");
    setDownloadUrl("");
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));
      const res = await fetch("/api/merge", {
        method: "POST",
        body: formData
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Merge failed.");
      }

      const blob = await res.blob();
      const nextUrl = URL.createObjectURL(blob);
      setDownloadUrl(nextUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Merge failed.";
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page-shell">
      <section className="hero">
        <span className="badge">Next.js PDF Studio</span>
        <h1>Merge PDFs in seconds with full control over order.</h1>
        <p>
          Add files, drag the sequence with move buttons, and download one clean merged PDF. Built
          with Next.js and a server-side merge API.
        </p>
      </section>

      <section
        className={`dropzone${dragging ? " active" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
      >
        <div className="drop-top">
          <div>
            <strong>Upload your PDFs</strong>
            <div className="hint">Drop files here or use the picker.</div>
          </div>
          <button className="pick-btn" onClick={() => inputRef.current?.click()} type="button">
            Choose PDFs
          </button>
          <input
            ref={inputRef}
            type="file"
            hidden
            accept="application/pdf"
            multiple
            onChange={(event) => addFiles(event.target.files)}
          />
        </div>
      </section>

      {files.length > 0 && (
        <>
          <div className="list">
            {files.map((file, index) => (
              <div className="item" key={`${file.name}-${index}`}>
                <div>
                  <strong>
                    {index + 1}. {file.name}
                  </strong>
                  <div>
                    <small>{formatSize(file.size)}</small>
                  </div>
                </div>
                <div className="controls">
                  <button onClick={() => moveItem(index, -1)} type="button" title="Move up">
                    ↑
                  </button>
                  <button onClick={() => moveItem(index, 1)} type="button" title="Move down">
                    ↓
                  </button>
                  <button onClick={() => removeItem(index)} type="button" title="Remove file">
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="actions">
            <button className="merge-btn" onClick={mergePdfs} disabled={!canMerge} type="button">
              {busy ? "Merging..." : "Merge PDFs"}
            </button>
            {downloadUrl && (
              <a className="download-btn" href={downloadUrl} download="merged.pdf">
                Download merged.pdf
              </a>
            )}
          </div>

          <p className={`status${error ? " error" : downloadUrl ? " ok" : ""}`}>
            {error
              ? error
              : downloadUrl
                ? "Merged successfully. Download your file."
                : `Files: ${files.length} | Total size: ${formatSize(totalSize)}`}
          </p>
        </>
      )}
    </main>
  );
}
