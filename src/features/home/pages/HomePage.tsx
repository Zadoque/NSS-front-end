import { useQuery } from "@tanstack/react-query";
import { isDemo, isProdMock } from "../../dashboard/api/sources/dataSource";
import { isLocalMock } from "../../../shared/api/runtime";
import { requestJson } from "../../../shared/api/http";
import { ROUTES } from "../../../shared/navigation/routes";
import { publicPostPageSchema, type PublicPost } from "../api/publicPostSchemas";

async function loadRecentPosts(): Promise<PublicPost[]> {
  const value: unknown = await requestJson("/public/posts?page=0&size=3");
  return publicPostPageSchema.parse(value).items.slice(0, 3);
}

export function HomePage() {
  const news = useQuery({ queryKey: ["public", "posts", "recent"], queryFn: loadRecentPosts, enabled: !isDemo || isLocalMock });
  const apiBase = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

  return <main className="home-page">
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-hero-copy">
        <div className="home-hero-brand"><img src="/institutional/brands/nss-logo.svg" alt="NSS — Núcleo de Situação de Saúde" /></div>
        <p className="eyebrow">NSS · Universidade Estadual do Norte Fluminense</p>
        <h1 id="home-title">Boletins e indicadores de saúde para consulta.</h1>
        <p className="home-hero-lede">Veja boletins e notícias. Os painéis epidemiológicos exigem autorização e informam a origem e o período dos dados.</p>
        <div className="hero-actions"><a className="btn btn-primary" href={ROUTES.bulletins}>Ver boletins <span aria-hidden="true">→</span></a><a className="btn btn-outline" href={ROUTES.login}>Acessar painéis <span aria-hidden="true">→</span></a></div>
        <a className="below-fold-hint" href="#home-news"><span aria-hidden="true">↓</span> Desça para consultar notícias recentes e outras informações</a>
      </div>
      <section className="home-quick-panel" aria-labelledby="quick-title">
        <p className="eyebrow">Acesso rápido</p>
        <h2 id="quick-title">Escolha o que deseja consultar</h2>
        <div className="quick-actions">
          <a className="quick-action" href={ROUTES.news}><span className="quick-icon" aria-hidden="true">▣</span><span><strong>Consultar notícias</strong><small>Informações do núcleo</small></span><span aria-hidden="true">→</span></a>
          <a className="quick-action" href={`${ROUTES.about}#metodologia`}><span className="quick-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM8 9h8M8 13h8M8 16h5" /></svg></span><span><strong>Como processamos os dados</strong><small>Fontes, tratamento e interpretação</small></span><span aria-hidden="true">→</span></a>
          <a className="quick-action" href={ROUTES.animalEpidemiology}><span className="quick-icon" aria-hidden="true">♡</span><span><strong>Painel epidemiológico animal</strong><small>Consultar a série histórica de esporotricose por município</small></span><span aria-hidden="true">→</span></a>
          <a className="quick-action" href={ROUTES.accessRequest}><span className="quick-icon" aria-hidden="true">+</span><span><strong>Solicitar acesso</strong><small>Solicite autorização para consultar os painéis</small></span><span aria-hidden="true">→</span></a>
        </div>
      </section>
    </section>

    <section className="home-news" id="home-news" aria-labelledby="recent-news-title">
      <div className="home-news-heading"><div><p className="eyebrow">Consulta pública</p><h2 id="recent-news-title">Notícias recentes</h2></div><a href={ROUTES.news} className="text-link">Todas as notícias <span aria-hidden="true">→</span></a></div>
      {news.isError ? <p className="empty-state" role="alert">Não foi possível carregar as notícias publicadas.</p> : isDemo && !isLocalMock ? <p className="empty-state" role="status">Nenhuma notícia está conectada na demonstração.</p> : news.isPending ? <p className="empty-state" role="status">Carregando notícias…</p> : news.data.length === 0 ? <p className="empty-state" role="status">Nenhuma notícia publicada no momento.</p> : <div className="news-grid">{news.data.map((post) => <a className="news-card" href={`${ROUTES.news}/${encodeURIComponent(post.slug)}`} key={post.id} aria-label={`${post.title}. Ler notícia`}>
        {post.coverAssetId ? <img className="news-card-image" src={`${apiBase}/api/public/media/${encodeURIComponent(post.coverAssetId)}`} alt="" loading="lazy" decoding="async" /> : <span className="news-card-cover-placeholder" aria-hidden="true" />}
        <span className="news-card-body"><span className="card-kicker">Publicação do NSS</span><strong>{post.title}</strong>{post.summary && <span>{post.summary}</span>}<span className="news-read-cta">Ler notícia <span aria-hidden="true">→</span></span></span>
      </a>)}</div>}
      {isProdMock && <p className="home-demo-note">Neste acesso, o mapa usa um snapshot estático de dados reais, sem conexão em tempo real com a API.</p>}
    </section>
  </main>;
}
