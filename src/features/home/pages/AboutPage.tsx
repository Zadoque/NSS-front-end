import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { requestJson } from "../../../shared/api/http";
import { isDemo } from "../../dashboard/api/sources/dataSource";
import { isLocalMock } from "../../../shared/api/runtime";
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
  const [failed, setFailed] = useState(false);
  if (!member.photoAssetId || failed) return <div className="team-photo-fallback" aria-hidden="true"><svg viewBox="0 0 32 32"><circle cx="16" cy="10" r="5" /><path d="M5 28c.8-6.2 4.8-9.5 11-9.5S26.2 21.8 27 28" /></svg></div>;
  return (
    <img
      className="team-photo"
      src={`${apiBase}/api/public/media/${encodeURIComponent(member.photoAssetId)}`}
      alt={`Fotografia de ${member.displayName}`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

function TeamSection() {
  const teamQuery = useQuery({
    queryKey: ["public", "team"],
    queryFn: async () => teamResponseSchema.parse(await requestJson("/public/team")),
    enabled: !isDemo || isLocalMock,
  });
  const members = (teamQuery.data?.team ?? []).filter((member) => member.visible);

  return (
    <section className="about-section" id="equipe" aria-labelledby="team-heading">
      <p className="section-label">EQUIPE</p>
      <h2 id="team-heading" tabIndex={-1}>Pessoas e funções</h2>
      <p>Cargos, perfis e fotografias são exibidos somente quando publicados pela chefia responsável.</p>
      {isDemo && !isLocalMock ? (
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
... (+50 lines) [see remaining: rtk proxy git show HEAD:src/features/home/pages/AboutPage.tsx | tail -n +167]
