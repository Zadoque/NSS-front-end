import { z } from "zod";

const richHref = (href: string) => !Array.from(href).some((character) => character.charCodeAt(0) < 33 || character.charCodeAt(0) === 127 || character === "\\") && !href.startsWith("//") && (!/^[a-z][a-z\d+.-]*:/i.test(href) || /^https:\/\//i.test(href));
const richMarkSchema = z.object({
  type: z.enum(["bold", "italic", "underline", "strike", "subscript", "superscript", "link"]),
  attrs: z.object({ href: z.string().max(2048).refine(richHref, "URL de link inválida.").optional(), title: z.string().max(300).optional() }).strict().optional(),
}).strict().superRefine((mark, context) => {
  if (mark.type === "link" && !mark.attrs?.href) context.addIssue({ code: "custom", message: "Link sem destino." });
});

export type RichNode = {
  type: "doc" | "paragraph" | "heading" | "blockquote" | "codeBlock" | "bulletList" | "orderedList" | "listItem" | "table" | "tableRow" | "tableHeader" | "tableCell" | "horizontalRule" | "text" | "hardBreak" | "image";
  text?: string;
  attrs?: { level?: number; start?: number; href?: string; title?: string; assetId?: string; label?: string; caption?: string; alt?: string; credit?: string; colspan?: number; rowspan?: number };
  marks?: Array<{ type: "bold" | "italic" | "underline" | "strike" | "subscript" | "superscript" | "link"; attrs?: { href?: string; title?: string } }>;
  content?: RichNode[];
};

const richNodeSchema: z.ZodType<RichNode> = z.lazy(() => z.object({
  type: z.enum(["doc", "paragraph", "heading", "blockquote", "codeBlock", "bulletList", "orderedList", "listItem", "table", "tableRow", "tableHeader", "tableCell", "horizontalRule", "text", "hardBreak", "image"]),
  text: z.string().max(20_000).optional(),
  attrs: z.object({
    level: z.number().int().min(1).max(6).optional(), start: z.number().int().min(1).optional(),
    href: z.string().max(2048).refine(richHref, "URL de link inválida.").optional(), title: z.string().max(300).optional(),
    assetId: z.string().uuid().optional(), label: z.string().min(1).max(120).optional(), caption: z.string().min(1).max(600).optional(),
    alt: z.string().min(1).max(300).optional(), credit: z.string().min(1).max(240).optional(),
    colspan: z.number().int().min(1).max(6).optional(), rowspan: z.number().int().min(1).max(20).optional(),
    colwidth: z.array(z.number().int().min(1).max(2000)).max(6).optional(),
  }).strict().optional(),
  marks: z.array(richMarkSchema).max(8).optional(),
  content: z.array(richNodeSchema).max(500).optional(),
}).strict());

export const richDocumentSchema = z.object({ schemaVersion: z.literal(1), type: z.literal("doc"), content: z.array(richNodeSchema).max(2000) }).strict();

const publicPostSchemaBase = z.object({
  id: z.string().uuid(), slug: z.string(), title: z.string(), summary: z.string().nullable(), subtitle: z.string().nullable(),
  coverAssetId: z.string().uuid().nullable(), content: richDocumentSchema, publishedAt: z.string().datetime({ offset: true }),
}).strict();
export const publicPostSchema = publicPostSchemaBase.superRefine((post, context) => {
  if (!richDocumentWithinLimits(post.content, post.coverAssetId)) context.addIssue({ code: "custom", message: "A notícia excede os limites permitidos do documento." });
});

export const publicPostPageSchema = z.object({
  items: z.array(publicPostSchema), page: z.number().int().nonnegative(), size: z.number().int().positive(), totalElements: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(), hasNext: z.boolean(),
}).strict();
export type PublicPost = z.infer<typeof publicPostSchema>;

export function richDocumentWithinLimits(document: z.infer<typeof richDocumentSchema>, coverAssetId?: string | null): boolean {
  if (new TextEncoder().encode(JSON.stringify(document)).byteLength > 1_048_576) return false;
  let imageCount = 0;
  let coverFound = false;
  const stack = document.content.map((node) => ({ node, depth: 1 }));
  while (stack.length) {
    const { node, depth } = stack.pop()!;
    if (depth > 32) return false;
    if (node.type === "image") {
      imageCount++;
      const attrs = node.attrs;
      if (!attrs?.assetId || !attrs.alt || !attrs.label || !attrs.caption || !attrs.credit || imageCount > 10) return false;
      if (attrs.assetId === coverAssetId) coverFound = true;
    }
    for (const child of node.content ?? []) stack.push({ node: child, depth: depth + 1 });
  }
  return imageCount + (coverAssetId && !coverFound ? 1 : 0) <= 10;
}
