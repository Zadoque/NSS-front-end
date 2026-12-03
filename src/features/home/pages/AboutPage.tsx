import { useQuery } from "@tanstack/react-query";
import { requestJson } from "../../../shared/api/http";
import { BrandMark } from "../../../shared/brand/BrandMark";
import { isDemo } from "../../dashboard/api/sources/dataSource";
import { teamResponseSchema, type TeamMember } from "../api/teamSchemas";
import {
  aboutDescription,
  aboutHistory,
  aboutMission,
  aboutPrinciples,
  aboutSections,
  aboutVision,
  animalMethodology,
  dataSources,
  institutionalGroups,
  interpretationNotes,
  processingSteps,
  sinanCatalog,
} from "../data/aboutContent";

const apiBase = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

function safeSocialUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function TeamPhoto({ member }: { member: TeamMember }) {
  if (!member.photoAssetId) {
    return <div className="team-photo-fallback" aria-hidden="true">{member.displayName.slice(0, 1).toLocaleUpperCase("pt-BR")}</div>;
  }
  return (
    <img
      className="team-photo"
      src={`${apiBase}/api/public/media/${encodeURIComponent(member.photoAssetId)}`}
      alt={`Fotografia de ${member.displayName}`}
      loading="lazy"
      decoding="async"
    />
  );
}

function TeamSection() {
  const teamQuery = useQuery({
    queryKey: ["public", "team"],
    queryFn: async () => teamResponseSchema.parse(await requestJson("/public/team")),
    enabled: !isDemo,
  });
  const members = (teamQuery.data?.team ?? []).filter((member) => member.visible);

  return (
    <section className="about-section" id="equipe" aria-labelledby="team-heading">
      <p className="section-label">EQUIPE</p>
      <h2 id="team-heading" tabIndex={-1}>Pessoas e funções</h2>
      <p>Cargos, perfis e fotografias são exibidos somente quando publicados pela chefia responsável.</p>
      {isDemo ? (
        <p className="empty-state" role="status">A equipe pública não está conectada no modo demonstração.</p>
      ) : teamQuery.isPending ? (
        <p className="empty-state" role="status">Carregando a equipe publicada…</p>
      ) : teamQuery.isError ? (
        <div className="team-error">
          <p role="alert">Não foi possível carregar a equipe publicada.</p>
          <button type="button" onClick={() => void teamQuery.refetch()}>Tentar novamente</button>
        </div>
      ) : members.length === 0 ? (
        <p className="empty-state" role="status">Nenhum integrante está publicado no momento.</p>
      ) : (
        <div className="team-grid">
          {members.map((member) => (
            <article className="card team-member" key={member.id}>
              <TeamPhoto member={member} />
              <div className="team-member-content">
                <h3>{member.displayName}</h3>
                <p><strong>{member.role}</strong></p>
                {member.description && <p>{member.description}</p>}
                {member.socialLinks.length > 0 && (
                  <ul className="team-social-links" aria-label={`Redes sociais de ${member.displayName}`}>
                    {member.socialLinks.map((link) => {
                      const href = safeSocialUrl(link);
                      return <li key={link}>{href ? <a href={href} target="_blank" rel="noopener noreferrer">{new URL(href).hostname}</a> : link}</li>;
                    })}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function AboutPage() {
  return (
    <>
      <header className="header">
        <BrandMark />
        <div><strong>Núcleo de Situação de Saúde</strong><p>UENF · Saúde e território</p></div>
        <nav className="home-nav" aria-label="Navegação pública">
          <a href="/">Início</a><a href="/noticias">Notícias</a><a href="/boletins">Boletins</a><a href="/login">Entrar</a>
        </nav>
      </header>
      <main className="about-page">
        <a className="back-home" href="/">← Voltar ao início</a>
        <div className="page-intro">
          <div className="section-label">INSTITUCIONAL</div>
          <h1>Sobre o NSS</h1>
          <p>Conheça o propósito do núcleo, sua organização e como os dados são processados.</p>
        </div>

        <nav className="card about-toc" aria-labelledby="about-toc-heading">
          <h2 id="about-toc-heading">Nesta página</h2>
          <ol>{aboutSections.map((section, index) => (
            <li key={section.id}><a href={`#${section.id}`}><span>{String(index + 1).padStart(2, "0")}</span>{section.title}<span aria-hidden="true">→</span></a></li>
          ))}</ol>
        </nav>

        <div className="about-grid">
          <section className="card about-section" id="nucleo" aria-labelledby="about-purpose-heading">
            <p className="section-label">NOSSA MISSÃO</p>
            <h2 id="about-purpose-heading" tabIndex={-1}>Para que existe o NSS</h2>
            <p>{aboutMission}</p>
            <h3>Descrição institucional</h3>
            <p>{aboutDescription}</p>
            <h3>Visão</h3>
            <p>{aboutVision}</p>
            <h3>Princípios</h3>
            <ul>{aboutPrinciples.map((principle) => <li key={principle}>{principle}</li>)}</ul>
          </section>

          <section className="card about-section" id="historia" aria-labelledby="about-history-heading">
            <p className="section-label">HISTÓRIA</p>
            <h2 id="about-history-heading" tabIndex={-1}>História do núcleo</h2>
            {aboutHistory.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            <p className="source-note">Fonte documental: <cite>Manual de Organização, Funcionamento e Gestão da Sala de Situação de Saúde</cite>, versão de agosto de 2026.</p>
          </section>

          <section className="card about-section about-institutions" id="instituicoes" aria-labelledby="institutions-heading">
            <p className="section-label">VINCULAÇÃO INSTITUCIONAL</p>
            <h2 id="institutions-heading" tabIndex={-1}>Instituições e hierarquia</h2>
            <p>A hierarquia visual apresenta universidades, pró-reitorias, centros, laboratórios e o NSS. A UnB é uma instituição independente da UENF.</p>
            {institutionalGroups.map((group) => (
              <section className="institution-group" key={group.title} aria-labelledby={`institution-${group.title}`}>
                <h3 id={`institution-${group.title}`}>{group.title}</h3>
                <div className="institution-grid">
                  {group.institutions.map((institution) => (
                    <article className="institution-card" key={institution.name}>
                      <div className="institution-logo-frame">
                        {institution.logo
                          ? <img src={`/institutional/brands/${institution.logo}`} alt={`Marca ${institution.name}`} loading="lazy" decoding="async" />
                          : <span className="institution-wordmark" aria-label={`Identificação tipográfica ${institution.name}`}>{institution.name}</span>}
                      </div>
                      <div><strong>{institution.name}</strong><p>{institution.fullName}</p>{institution.note && <small>{institution.note}</small>}</div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
            <p className="institutional-links">
              Referências oficiais: <a href="https://uenf.br/portal/institucional-2/centros-e-laboratorios/" target="_blank" rel="noopener noreferrer">centros e laboratórios da UENF</a>, <a href="https://uenf.br/portal/institucional/pro-reitorias/" target="_blank" rel="noopener noreferrer">pró-reitorias</a> e <a href="https://uenf.br/proac/" target="_blank" rel="noopener noreferrer">PROAC</a>.
            </p>
          </section>

          <TeamSection />

          <section className="card about-section about-methodology" id="metodologia" aria-labelledby="methodology-heading">
            <p className="section-label">TRANSPARÊNCIA DOS INDICADORES</p>
            <h2 id="methodology-heading" tabIndex={-1}>Como processamos os dados</h2>
            <p>Conheça as fontes de informação, o caminho dos registros até os indicadores e os limites de interpretação.</p>
            <div className="source-grid">
              {dataSources.map((source) => (
                <article className="source-card" key={source.title}>
                  <h3>{source.title}</h3><p>{source.description}</p>
                  <ul>{source.links.map((link) => <li key={link.href}><a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a></li>)}</ul>
                </article>
              ))}
            </div>
            <h3>Da notificação ao indicador</h3>
            <ol className="method-steps">{processingSteps.map((step, index) => (
              <li className="method-step" key={step.title}><span aria-hidden="true">{index + 1}</span><div><h4>{step.title}</h4><p>{step.description}</p></div></li>
            ))}</ol>
            <section className="sinan-catalog" aria-labelledby="sinan-catalog-heading">
              <h3 id="sinan-catalog-heading">Tabela 1 — Doenças e agravos de saúde humana</h3>
              <p>Catálogo de referência do NSS para consultas ao SINAN. A disponibilidade depende das publicações validadas por doença, ano e território.</p>
              <details>
                <summary>Ver os {sinanCatalog.length} códigos do catálogo</summary>
                <div className="table-scroller" tabIndex={0} role="region" aria-label="Tabela de doenças e agravos do SINAN">
                  <table><caption className="sr-only">Códigos e nomes do catálogo de doenças e agravos humanos</caption><thead><tr><th scope="col">Código da fonte</th><th scope="col">Doença ou agravo</th></tr></thead>
                    <tbody>{[...sinanCatalog].sort((a, b) => a[1].localeCompare(b[1], "pt-BR")).map(([code, name]) => <tr key={code}><td>{code}</td><td>{name}</td></tr>)}</tbody>
                  </table>
                </div>
                <p className="source-note">Fonte: catálogo de agravos do NSS-pipeline, referência da RFC 1.7. A lista não indica que todos os agravos possuam publicação atual.</p>
              </details>
            </section>
            <section className="animal-methodology" aria-labelledby="animal-methodology-heading">
              <p className="section-label">SAÚDE ANIMAL · CAMPOS DOS GOYTACAZES</p>
              <h3 id="animal-methodology-heading">Como tratamos os dados de esporotricose</h3>
              {animalMethodology.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              <p><a href="https://www.gov.br/saude/pt-br" target="_blank" rel="noopener noreferrer">Referência: Ministério da Saúde</a></p>
            </section>
            <aside className="methodology-cautions" aria-labelledby="methodology-cautions-heading">
              <h3 id="methodology-cautions-heading">Cuidados ao interpretar os dados</h3>
              <ul>{interpretationNotes.map((note) => <li key={note}>{note}</li>)}</ul>
            </aside>
          </section>

          <section className="card about-section" id="transparencia" aria-labelledby="transparency-heading">
            <p className="section-label">CONTATO E TRANSPARÊNCIA</p>
            <h2 id="transparency-heading" tabIndex={-1}>Canais institucionais</h2>
            <p>Os canais oficiais de atendimento serão publicados após validação institucional.</p>
            <p><a href="/solicitar-acesso">Solicitar acesso</a> · <a href="/privacidade">Política de privacidade</a> · <a href="/termos">Termos de uso</a></p>
          </section>
        </div>
        <a className="about-return" href="#about-toc-heading">Voltar ao sumário de Sobre</a>
        <footer>NSS / UENF <span>Conteúdo institucional estático; a equipe é atualizada após publicação pela chefia.</span></footer>
      </main>
    </>
  );
}
