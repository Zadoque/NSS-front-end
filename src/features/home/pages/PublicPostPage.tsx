import { useEffect, useState } from "react";
import { requestJson } from "../../../shared/api/http";
import { isDemo } from "../../dashboard/api/sources/dataSource";
import { isLocalMock } from "../../../shared/api/runtime";
import { publicPostSchema } from "../api/publicPostSchemas";
import { findRichImage, RichDocumentView } from "../components/RichDocumentView";

export function PublicPostPage({ slug }: { slug: string }) {
  const [post, setPost] = useState<ReturnType<typeof publicPostSchema.parse> | null>(null);
  const apiBase = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (isDemo && !isLocalMock) return;
    requestJson(`/public/posts/${encodeURIComponent(slug)}`)
      .then((value) => setPost(publicPostSchema.parse(value)))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Não foi possível carregar a notícia."));
  }, [slug]);
  const cover = post?.coverAssetId ? findRichImage(post.content, post.coverAssetId) : undefined;
  return <>
    <main className="public-content-page"><a className="back-home" href="/noticias">← Voltar às notícias</a>{error ? <p className="form-error" role="alert">{error}</p> : isDemo && !isLocalMock ? <p className="empty-state" role="status">Notícia não conectada no modo demonstração.</p> : !post ? <p role="status">Carregando notícia…</p> : <article className="card public-content-card"><div className="section-label">{isLocalMock ? "NOTÍCIA FICTÍCIA · DEMONSTRAÇÃO" : "NOTÍCIA PUBLICADA"}</div><h1>{post.title}</h1>{post.subtitle && <p className="lede">{post.subtitle}</p>}{post.summary && <p className="lede">{post.summary}</p>}{post.coverAssetId && <figure className="rich-image post-cover"><img src={`${apiBase}/api/public/media/${encodeURIComponent(post.coverAssetId)}`} alt={cover?.alt ?? post.title} loading="eager" decoding="async" /><figcaption><strong>{cover?.label ?? "Capa da notícia"}</strong><span>{cover?.caption ?? post.summary ?? post.title}</span>{cover?.credit && <small>{cover.credit}</small>}</figcaption></figure>}<p className="public-content-date"><time dateTime={post.publishedAt}>{new Date(post.publishedAt).toLocaleDateString("pt-BR")}</time></p><RichDocumentView document={post.content} apiBase={apiBase} omitAssetId={post.coverAssetId ?? undefined} /></article>}</main>
  </>;
}
