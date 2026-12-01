import type { NoticeCategory, NoticeStatus } from "@/generated/prisma/client";
import { slugifyNoticeTitle } from "@/lib/notice-slug";

export const noticeCategories = [
  "GENERAL",
  "ADMISSION",
  "TRAINING",
  "EXAMINATION",
  "EVENTS",
] as const satisfies readonly NoticeCategory[];

export const noticeStatuses = [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
] as const satisfies readonly NoticeStatus[];

const maxAttachmentSize = 8 * 1024 * 1024;
const allowedAttachmentType = "application/pdf";

export type ParsedNotice = {
  title: string;
  slug: string;
  description: string;
  category: NoticeCategory;
  status: NoticeStatus;
  pinned: boolean;
  publishedAt: Date;
  attachmentName?: string | null;
  attachmentData?: string | null;
};

type ParseResult =
  | { success: true; input: ParsedNotice }
  | { success: false; message: string };

export async function parseNoticeForm(
  form: FormData,
  existing?: {
    title: string;
    slug: string;
    description: string;
    category: NoticeCategory;
    status: NoticeStatus;
    pinned: boolean;
    publishedAt: Date;
    attachmentName: string | null;
    attachmentData: string | null;
  },
): Promise<ParseResult> {
  const field = (name: string, fallback: string) => {
    const value = form.get(name);
    return value === null ? fallback : String(value).trim();
  };
  const title = field("title", existing?.title ?? "");
  const description = field("description", existing?.description ?? "");
  const requestedSlug = field("slug", title);
  const slug = slugifyNoticeTitle(requestedSlug);
  const category = field("category", existing?.category ?? "GENERAL");
  const status = field("status", existing?.status ?? "DRAFT");
  const publishedAtValue = field(
    "publishedAt",
    existing?.publishedAt.toISOString().slice(0, 10) ??
      new Date().toISOString().slice(0, 10),
  );
  const pinnedValue = form.get("pinned");
  const pinned =
    pinnedValue === null ? (existing?.pinned ?? false) : pinnedValue === "true";
  const attachmentValue = form.get("attachment");

  if (!title || title.length > 191) {
    return { success: false, message: "Title is required and must be 191 characters or fewer." };
  }
  if (!description || description.length > 60000) {
    return { success: false, message: "Description is required and must be 60,000 characters or fewer." };
  }
  if (!slug) {
    return { success: false, message: "The title must contain letters or numbers to create a slug." };
  }
  if (!(noticeCategories as readonly string[]).includes(category)) {
    return { success: false, message: "Select a valid notice category." };
  }
  if (!(noticeStatuses as readonly string[]).includes(status)) {
    return { success: false, message: "Select a valid publication status." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(publishedAtValue) || Number.isNaN(Date.parse(publishedAtValue))) {
    return { success: false, message: "Enter a valid publication date." };
  }

  let attachmentName = existing?.attachmentName ?? null;
  let attachmentData = existing?.attachmentData ?? null;
  if (attachmentValue !== null) {
    if (!(attachmentValue instanceof File)) {
      return { success: false, message: "Invalid PDF attachment." };
    }
    if (attachmentValue.size > 0) {
      if (
        attachmentValue.type !== allowedAttachmentType ||
        attachmentValue.size > maxAttachmentSize
      ) {
        return { success: false, message: "Attachment must be a PDF no larger than 8 MB." };
      }
      const bytes = Buffer.from(await attachmentValue.arrayBuffer());
      if (bytes.length < 5 || bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
        return { success: false, message: "The uploaded file is not a valid PDF." };
      }
      attachmentName = attachmentValue.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(0, 191);
      attachmentData = `data:application/pdf;base64,${bytes.toString("base64")}`;
    } else if (!existing) {
      attachmentName = null;
      attachmentData = null;
    }
  }
  if (form.get("removeAttachment") === "true") {
    attachmentName = null;
    attachmentData = null;
  }

  return {
    success: true,
    input: {
      title,
      slug,
      description,
      category: category as NoticeCategory,
      status: status as NoticeStatus,
      pinned,
      publishedAt: new Date(`${publishedAtValue}T00:00:00.000Z`),
      attachmentName,
      attachmentData,
    },
  };
}
