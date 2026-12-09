import { ROUTES } from "../../../shared/navigation/routes";

export function HomePage() {
  return <main className="home-page">
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-hero-copy">
        <div className="home-hero-brand"><img src="/institutional/brands/nss-logo.svg" alt="NSS — Núcleo de Situação de Saúde" /></div>
        <p className="eyebrow">NSS · Universidade Estadual do Norte Fluminense</p>
        <h1 id="home-title">Mapas epidemiológicos para consulta pública.</h1>
        <p className="home-hero-lede">Explore informações agregadas de saúde humana e animal, com filtros territoriais e metadados sobre as fontes e períodos disponíveis.</p>
        <div className="hero-actions"><a className="btn btn-primary" href={ROUTES.dashboard}>Mapa de saúde humana <span aria-hidden="true">→</span></a><a className="btn btn-outline" href={ROUTES.animalEpidemiology}>Mapa de saúde animal <span aria-hidden="true">→</span></a></div>
      </div>
      <section className="home-quick-panel" aria-labelledby="quick-title">
        <p className="eyebrow">Núcleo de Situação de Saúde</p>
        <h2 id="quick-title">Sobre as consultas</h2>
        <p>Os mapas apresentam dados epidemiológicos agregados e seus metadados de publicação.</p>
        <a className="text-link" href={ROUTES.about}>Conheça o NSS e as fontes dos dados <span aria-hidden="true">→</span></a>
      </section>
    </section>
  </main>;
}
