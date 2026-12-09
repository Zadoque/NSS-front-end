import { useEffect, useState } from "react";
import { requestJson } from "../../../shared/api/http";
import { isDemo } from "../../dashboard/api/sources/dataSource";
import { legalDocuments } from "../data/legalDocuments";

function plainText(html: string) {
  const document = new DOMParser().parseFromString(html, "text/html");
  document.querySelectorAll("script,style,template").forEach((element) => element.remove());
  const blocks = [...document.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,blockquote")];
  return (blocks.length ? blocks.map((block) => block.textContent?.trim()).filter(Boolean).join("\n\n") : document.body.textContent ?? "").trim();
}

export function LegalPage({ slug, title }: { slug: string; title: string }) {
  const document = legalDocuments[slug as keyof typeof legalDocuments];
  const [publishedDocument, setPublishedDocument] = useState<{ slug: string; text: string; revision?: number } | null>(null);
  const published = publishedDocument?.slug === slug ? publishedDocument : null;
  useEffect(() => {
    if (isDemo) return;
    let active = true;
    requestJson(`/public/legal/${slug}`)
      .then((value) => {
        if (!value || typeof value !== "object" || typeof (value as Record<string, unknown>).html !== "string") return;
        const body = value as Record<string, unknown>;
        const text = plainText(body.html as string);
        if (active && text) setPublishedDocument({ slug, text, revision: typeof body.revision === "number" ? body.revision : undefined });
      })
      .catch(() => { /* the reviewed static document remains available if the CMS has no publication */ });
    return () => { active = false; };
  }, [slug]);
  return <>
    <main className="legal-page"><a className="back-home" href="/">← Voltar ao início</a><div className="page-intro"><div className="section-label">DOCUMENTO INSTITUCIONAL</div><h1>{title}</h1><p>{document.introduction}</p><p className="mt-2 text-sm text-slate-600">Atualizado em {document.updatedAt}.</p></div>
      <article className="card legal-card space-y-7 p-5 sm:p-8">
        {published ? <><p className="text-sm font-semibold text-nss-muted">Versão publicada pelo NSS{published.revision !== undefined ? ` · revisão ${published.revision}` : ""}</p><div className="whitespace-pre-line leading-7 text-slate-700">{published.text}</div></> : <>
          <p className="leading-7 text-slate-700">{document.introduction}</p>
          {document.sections.map((section) => <section className="space-y-3" key={section.title}>
            <h2 className="text-xl font-semibold text-slate-900">{section.title}</h2>
            {section.paragraphs?.map((paragraph) => <p className="leading-7 text-slate-700" key={paragraph}>{paragraph}</p>)}
            {section.items && <ul className="list-disc space-y-2 pl-6 leading-7 text-slate-700">{section.items.map((item) => <li key={item}>{item}</li>)}</ul>}
            {section.links && <ul className="grid gap-2">{section.links.map((link) => <li key={link.href}><a className="font-semibold underline underline-offset-2" href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a></li>)}</ul>}
          </section>)}
        </>}
      </article>
    </main>
  </>;
}
