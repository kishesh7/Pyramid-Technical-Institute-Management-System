"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchDashboardData } from "@/lib/dashboard-data";
import { slugifyNoticeTitle } from "@/lib/notice-slug";

const categories = [
  ["GENERAL", "General"],
  ["ADMISSION", "Admission"],
  ["TRAINING", "Training"],
  ["EXAMINATION", "Examination"],
  ["EVENTS", "Events"],
] as const;
const statuses = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

type NoticeStatus = (typeof statuses)[number];
type Notice = {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: (typeof categories)[number][0];
  status: NoticeStatus;
  pinned: boolean;
  publishedAt: string;
  attachmentName: string | null;
};
type NoticeForm = {
  title: string;
  description: string;
  category: Notice["category"];
  status: NoticeStatus;
  pinned: boolean;
  publishedAt: string;
};
type ApiResult = { notices: Notice[] };

const emptyForm = (): NoticeForm => ({
  title: "",
  description: "",
  category: "GENERAL",
  status: "DRAFT",
  pinned: false,
  publishedAt: new Date().toISOString().slice(0, 10),
});

export default function NoticeManagementPage() {
  const queryClient = useQueryClient();
  const queryKey = ["dashboard", "notices"] as const;
  const noticesQuery = useQuery({
    queryKey,
    queryFn: () => fetchDashboardData<ApiResult>("/api/admin/notices"),
  });
  const notices = noticesQuery.data?.notices ?? [];
  const [form, setForm] = useState<NoticeForm>(emptyForm);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const visibleNotices = useMemo(
    () => notices.filter((notice) => filter === "ALL" || notice.status === filter),
    [filter, notices],
  );
  const editingNotice = notices.find((notice) => notice.id === editingId);
  const displayError = error || (noticesQuery.isError ? noticesQuery.error.message : "");

  function resetForm() {
    setForm(emptyForm());
    setAttachment(null);
    setRemoveAttachment(false);
    setEditingId(null);
    setError("");
    setMessage("");
  }

  function startEditing(notice: Notice) {
    setEditingId(notice.id);
    setForm({
      title: notice.title,
      description: notice.description,
      category: notice.category,
      status: notice.status,
      pinned: notice.pinned,
      publishedAt: new Date(notice.publishedAt).toISOString().slice(0, 10),
    });
    setAttachment(null);
    setRemoveAttachment(false);
    setError("");
    document.getElementById("notice-editor")?.scrollIntoView({ behavior: "smooth" });
  }

  async function saveNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    const body = new FormData();
    body.set("title", form.title);
    body.set("slug", slugifyNoticeTitle(form.title));
    body.set("description", form.description);
    body.set("category", form.category);
    body.set("status", form.status);
    body.set("pinned", String(form.pinned));
    body.set("publishedAt", form.publishedAt);
    if (attachment) body.set("attachment", attachment);
    if (removeAttachment) body.set("removeAttachment", "true");

    try {
      const response = await fetch(
        editingId ? `/api/admin/notices/${encodeURIComponent(editingId)}` : "/api/admin/notices",
        { method: editingId ? "PATCH" : "POST", body },
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save notice.");
      }
      const title = result.notice.title as string;
      resetForm();
      await queryClient.invalidateQueries({ queryKey });
      setMessage(`"${title}" ${editingId ? "updated" : "created"} successfully.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save notice.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteNotice(notice: Notice) {
    if (!window.confirm(`Permanently delete "${notice.title}"? This cannot be undone.`)) return;
    setDeletingId(notice.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/notices/${encodeURIComponent(notice.id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to delete notice.");
      if (editingId === notice.id) resetForm();
      await queryClient.invalidateQueries({ queryKey });
      setMessage(`"${notice.title}" was deleted.`);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete notice.");
    } finally {
      setDeletingId(null);
    }
  }

  async function changeNotice(notice: Notice, changes: Partial<NoticeForm>) {
    const body = new FormData();
    body.set("status", changes.status ?? notice.status);
    body.set("pinned", String(changes.pinned ?? notice.pinned));
    body.set("title", notice.title);
    body.set("slug", notice.slug);
    body.set("description", notice.description);
    body.set("category", notice.category);
    body.set("publishedAt", new Date(notice.publishedAt).toISOString().slice(0, 10));
    try {
      const response = await fetch(`/api/admin/notices/${encodeURIComponent(notice.id)}`, { method: "PATCH", body });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Unable to update notice.");
      await queryClient.invalidateQueries({ queryKey });
    } catch (changeError) {
      setError(changeError instanceof Error ? changeError.message : "Unable to update notice.");
    }
  }

  const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100";

  return (
    <div className="mx-auto max-w-7xl space-y-6 font-sofia">
      <header className="rounded-3xl border border-sky-100 bg-linear-to-br from-white via-sky-50 to-cyan-50 px-6 py-7 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">Administration</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Notice Management</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">Create notices, manage publication status, and share important updates with the public.</p>
      </header>

      <section id="notice-editor" className="scroll-mt-24 rounded-2xl border border-sky-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">{editingId ? "Edit notice" : "Create a notice"}</h2>
          {editingId && <button className="text-sm font-semibold text-slate-500 hover:text-slate-800" onClick={resetForm} type="button">Cancel editing</button>}
        </div>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={saveNotice}>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            Notice title *
            <input className={inputClass} maxLength={191} onChange={(event) => setForm({ ...form, title: event.target.value })} required value={form.title} />
            <span className="mt-1 block text-xs text-slate-500">Slug: {slugifyNoticeTitle(form.title) || "generated-from-title"}</span>
          </label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            Description *
            <textarea className={`${inputClass} min-h-40 resize-y`} maxLength={60000} onChange={(event) => setForm({ ...form, description: event.target.value })} required value={form.description} />
            <span className="mt-1 block text-xs text-slate-500">Plain text with line breaks; shown safely without HTML rendering.</span>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Category
            <select className={inputClass} onChange={(event) => setForm({ ...form, category: event.target.value as Notice["category"] })} value={form.category}>
              {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Publication status
            <select className={inputClass} onChange={(event) => setForm({ ...form, status: event.target.value as NoticeStatus })} value={form.status}>
              {statuses.map((status) => <option key={status} value={status}>{status[0] + status.slice(1).toLowerCase()}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Publication date
            <input className={inputClass} onChange={(event) => setForm({ ...form, publishedAt: event.target.value })} required type="date" value={form.publishedAt} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            PDF attachment {editingNotice?.attachmentName && <span className="font-normal text-slate-500">(current: {editingNotice.attachmentName})</span>}
            <input accept="application/pdf,.pdf" className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-sky-50 file:px-3 file:py-1 file:font-semibold file:text-sky-800`} onChange={(event) => setAttachment(event.target.files?.[0] ?? null)} type="file" />
            <span className="mt-1 block text-xs text-slate-500">PDF only, maximum 8 MB.</span>
            {editingNotice?.attachmentName && (
              <span className="mt-2 flex items-center gap-2 text-xs">
                <input checked={removeAttachment} id="remove-attachment" onChange={(event) => setRemoveAttachment(event.target.checked)} type="checkbox" />
                <label htmlFor="remove-attachment">Remove current attachment</label>
              </span>
            )}
          </label>
          <label className="flex items-center gap-2 self-center text-sm font-medium text-slate-700">
            <input checked={form.pinned} className="h-4 w-4 accent-sky-700" onChange={(event) => setForm({ ...form, pinned: event.target.checked })} type="checkbox" />
            Pin as important
          </label>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button className="rounded-lg bg-sky-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-900 disabled:opacity-60" disabled={saving} type="submit">{saving ? "Saving..." : editingId ? "Save changes" : "Create notice"}</button>
            <button className="rounded-lg border border-sky-200 px-5 py-2.5 text-sm font-semibold text-sky-800 hover:bg-sky-50" onClick={() => setPreviewOpen(true)} type="button">Preview</button>
          </div>
        </form>
        {displayError && <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{displayError}</p>}
        {message && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700" role="status">{message}</p>}
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Existing notices</h2>
          <label className="text-sm text-slate-600">
            Filter
            <select className="ml-2 rounded-lg border border-slate-300 bg-white px-3 py-2" onChange={(event) => setFilter(event.target.value)} value={filter}>
              <option value="ALL">All statuses</option>
              {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
        </div>
        {noticesQuery.isPending ? <p className="mt-4 text-sm text-slate-500">Loading notices...</p> : visibleNotices.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-sky-200 bg-white p-7 text-center text-sm text-slate-500">No notices yet. Create one above to get started.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {visibleNotices.map((notice) => (
              <article className="flex flex-col gap-4 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5" key={notice.id}>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{notice.title}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${notice.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" : notice.status === "ARCHIVED" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"}`}>{notice.status}</span>
                    {notice.pinned && <span className="text-xs font-semibold text-amber-700">★ Pinned</span>}
                  </div>
                  <p className="mt-1 truncate text-sm text-slate-500">{notice.category.toLowerCase()} · {notice.slug} · {new Date(notice.publishedAt).toLocaleDateString()}{notice.attachmentName ? ` · ${notice.attachmentName}` : ""}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {notice.status === "PUBLISHED" && <Link className="rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-50" href={`/notices/${encodeURIComponent(notice.slug)}`} target="_blank">View</Link>}
                  <button className="rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-50" onClick={() => startEditing(notice)} type="button">Edit</button>
                  <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50" onClick={() => void changeNotice(notice, { pinned: !notice.pinned })} type="button">{notice.pinned ? "Unpin" : "Pin"}</button>
                  <select aria-label={`Set publication status for ${notice.title}`} className="rounded-lg border border-slate-200 bg-white px-2 text-sm" onChange={(event) => void changeNotice(notice, { status: event.target.value as NoticeStatus })} value={notice.status}>
                    {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                  <button className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50" disabled={deletingId !== null} onClick={() => void deleteNotice(notice)} type="button">{deletingId === notice.id ? "Deleting..." : "Delete"}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {previewOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setPreviewOpen(false)}>
          <section aria-labelledby="notice-preview-title" aria-modal="true" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8" onClick={(event) => event.stopPropagation()} role="dialog">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-sky-700">Notice preview · {form.category.toLowerCase()}</p>
                <h2 className="mt-2 text-2xl font-bold text-slate-900" id="notice-preview-title">{form.title || "Notice title"}</h2>
                <p className="mt-2 text-sm text-slate-500">{form.publishedAt ? new Date(`${form.publishedAt}T00:00:00`).toLocaleDateString() : ""} · {form.status}</p>
              </div>
              <button aria-label="Close preview" className="rounded-lg border px-3 py-1 text-slate-600" onClick={() => setPreviewOpen(false)} type="button">✕</button>
            </div>
            <p className="mt-6 whitespace-pre-wrap break-words leading-7 text-slate-700">{form.description || "Notice description preview..."}</p>
            {(attachment || editingNotice?.attachmentName) && <p className="mt-6 rounded-lg bg-sky-50 p-3 text-sm text-sky-900">PDF attachment: {attachment?.name ?? editingNotice?.attachmentName}</p>}
            <div className="mt-7 flex justify-end">
              <button className="rounded-lg bg-sky-800 px-4 py-2 text-sm font-semibold text-white" onClick={() => setPreviewOpen(false)} type="button">Close preview</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
