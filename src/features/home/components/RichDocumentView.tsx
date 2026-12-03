import { createElement, type ReactNode } from "react";
import type { RichNode } from "../api/publicPostSchemas";

function withMarks(children: ReactNode, node: RichNode, key: string): ReactNode {
  return (node.marks ?? []).reduce<ReactNode>((content, mark, index) => {
    const markKey = `${key}-mark-${index}`;
    switch (mark.type) {
      case "bold": return <strong key={markKey}>{content}</strong>;
      case "italic": return <em key={markKey}>{content}</em>;
      case "underline": return <u key={markKey}>{content}</u>;
      case "strike": return <s key={markKey}>{content}</s>;
      case "subscript": return <sub key={markKey}>{content}</sub>;
      case "superscript": return <sup key={markKey}>{content}</sup>;
      case "link": return mark.attrs?.href ? <a key={markKey} href={mark.attrs.href} title={mark.attrs.title} rel={/^https:\/\//i.test(mark.attrs.href) ? "noopener noreferrer" : undefined}>{content}</a> : content;
    }
  }, children);
}

function renderNode(node: RichNode, apiBase: string, key: string, omitAssetId?: string): ReactNode {
  if (node.type === "text") return withMarks(node.text ?? "", node, key);
  if (node.type === "hardBreak") return <br key={key} />;
  if (node.type === "horizontalRule") return <hr key={key} />;
  if (node.type === "image") {
    const attrs = node.attrs;
    if (attrs?.assetId === omitAssetId) return null;
    if (!attrs?.assetId || !attrs.alt || !attrs.label || !attrs.caption || !attrs.credit) return null;
    return <figure className="rich-image" key={key}><img src={`${apiBase}/api/public/media/${encodeURIComponent(attrs.assetId)}`} alt={attrs.alt} loading="lazy" decoding="async" /><figcaption><strong>{attrs.label}</strong><span>{attrs.caption}</span><small>{attrs.credit}</small></figcaption></figure>;
  }
  const children = (node.content ?? []).map((child, index) => renderNode(child, apiBase, `${key}-${index}`, omitAssetId));
  const attrs = node.attrs;
  switch (node.type) {
    case "doc": return <>{children}</>;
    case "paragraph": return <p key={key}>{children}</p>;
    case "heading": return createElement(`h${attrs?.level ?? 2}`, { key }, children);
    case "blockquote": return <blockquote key={key}>{children}</blockquote>;
    case "codeBlock": return <pre key={key}><code>{children}</code></pre>;
    case "bulletList": return <ul key={key}>{children}</ul>;
    case "orderedList": return <ol key={key} start={attrs?.start}>{children}</ol>;
    case "listItem": return <li key={key}>{children}</li>;
    case "table": return <div className="rich-table-wrap" key={key} tabIndex={0} role="region" aria-label="Tabela da notícia"><table><tbody>{children}</tbody></table></div>;
    case "tableRow": return <tr key={key}>{children}</tr>;
    case "tableHeader": return <th key={key} colSpan={attrs?.colspan} rowSpan={attrs?.rowspan} scope="col">{children}</th>;
    case "tableCell": return <td key={key} colSpan={attrs?.colspan} rowSpan={attrs?.rowspan}>{children}</td>;
    default: return null;
  }
}

export function RichDocumentView({ document, apiBase, omitAssetId }: { document: { content: RichNode[] }; apiBase: string; omitAssetId?: string }) {
  return <div className="rich-document">{document.content.map((node, index) => renderNode(node, apiBase, `node-${index}`, omitAssetId))}</div>;
}

export function findRichImage(document: { content: RichNode[] }, assetId: string): NonNullable<RichNode["attrs"]> | undefined {
  const stack = [...document.content];
  while (stack.length) {
    const node = stack.pop()!;
    if (node.type === "image" && node.attrs?.assetId === assetId) return node.attrs;
    stack.push(...(node.content ?? []));
  }
  return undefined;
}
