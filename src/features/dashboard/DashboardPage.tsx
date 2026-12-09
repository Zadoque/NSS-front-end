import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { isDemo, isProdMock } from "./api/sources/dataSource";
import { mapViews } from "./geography/maps";
import { useDashboardModel } from "./hooks/useDashboardModel";
import { GeographicMap } from "./components/GeographicMap";
import { GeographyBreadcrumb } from "./components/GeographyBreadcrumb";
import { GeographySelector } from "./components/GeographySelector";
import { FilterPanel } from "./components/FilterPanel";
import { MunicipalityRanking } from "./components/MunicipalityRanking";
import { TerritoryRanking } from "./components/TerritoryRanking";
import { MobileDashboardContext } from "./components/MobileDashboardContext";
import { MobileDashboardNav, type MobileDashboardTab } from "./components/MobileDashboardNav";
import { DashboardViewSwitcher, type DashboardView } from "./components/DashboardViewSwitcher";
import { DashboardAnalyticsViews } from "./components/DashboardAnalyticsViews";
export function DashboardPage({ animalOnly = false }: { animalOnly?: boolean }) {
  const { navigation, mapLevel, selectedGeography, select, navigate, goBack, skipDistricts, metadata, filters, query, districtQuery, items, municipal, territorial, selectionInfo, panel, municipalityOnly } = useDashboardModel(animalOnly);
  const [mobileTab, setMobileTab] = useState<MobileDashboardTab>("map");
  const [activeView, setActiveView] = useState<DashboardView>("map");
  const viewScrollY = useRef<Partial<Record<DashboardView, number>>>({});
  const visitedViews = useRef<Set<DashboardView>>(new Set(["map"]));
  const previousView = useRef<DashboardView>("map");
  const rankingAvailable = !animalOnly && (mapLevel === "BRAZIL_REGIONS" || mapLevel === "SOUTHEAST_STATES" || mapLevel === "NATIONAL_STATES" || municipal || mapLevel === "CAMPOS_DISTRICTS" || mapLevel === "CAMPOS_NEIGHBORHOODS" || mapLevel === "MUNICIPALITY_DISTRICTS" || mapLevel === "MUNICIPALITY_NEIGHBORHOODS");
  const areaRankingLevel = mapLevel === "BRAZIL_REGIONS" ? "region" : mapLevel === "SOUTHEAST_STATES" || mapLevel === "NATIONAL_STATES" ? "state" : null;
  const selectedTotal = animalOnly ? items.find(item => item.code === "3301009")?.notificationsTotal ?? null : query.data?.totalNotifications;
  useLayoutEffect(() => {
    if (previousView.current === activeView) return;
    const hasVisited = visitedViews.current.has(activeView);
    const savedPosition = viewScrollY.current[activeView];
    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        const switcher = document.getElementById("dashboard-view-switcher");
        const firstVisitTarget = switcher ? window.scrollY + switcher.getBoundingClientRect().top - 16 : 0;
        const target = hasVisited && savedPosition !== undefined ? savedPosition : Math.max(0, firstVisitTarget);
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo(0, Math.min(target, maxScroll));
      });
    });
    previousView.current = activeView;
    visitedViews.current.add(activeView);
    return () => {
      window.cancelAnimationFrame(firstFrame);
      if (secondFrame) window.cancelAnimationFrame(secondFrame);
    };
  }, [activeView]);
  useEffect(() => {
    const saveScroll = () => { if (visitedViews.current.has(activeView)) viewScrollY.current[activeView] = window.scrollY; };
    window.addEventListener("scroll", saveScroll, { passive: true });
    return () => window.removeEventListener("scroll", saveScroll);
  }, [activeView]);
  const changeView = (view: DashboardView) => {
    if (view !== activeView) {
      viewScrollY.current[activeView] = window.scrollY;
      visitedViews.current.add(activeView);
    }
    setActiveView(view);
    if (view === "map") setMobileTab("map");
  };
  return (
    <>
      <main>
        <a className="back-home" href="/">← Página inicial</a>
        <div className="page-intro">
          <div className="section-label">TERRITÓRIO E SAÚDE</div>
          <h1>{animalOnly ? "Painel epidemiológico animal" : "Um olhar sobre o território"}</h1>
        <p>
            {animalOnly ? "Consulte a série histórica de esporotricose por município. As notificações clínicas veterinárias ficam em uma área separada." : "Explore o mapa e consulte as notificações por período nos municípios cobertos."}
          </p>
        </div>
        <div className="dashboard-territory-selection">
          <MobileDashboardContext filters={filters} selectionName={selectedGeography?.name ?? mapViews[mapLevel].title} total={selectedTotal} pending={query.isPending} />
          <div className="dashboard-map-navigation">
            {!animalOnly && <GeographyBreadcrumb level={mapLevel} navigate={navigate} selected={selectedGeography} goBack={goBack} skipDistricts={skipDistricts} />}
            {!animalOnly && <GeographySelector key={mapLevel} navigation={navigation} districtItems={districtQuery.data?.items ?? []} municipalityOnly={municipalityOnly} />}
          </div>
        </div>
        <DashboardViewSwitcher activeView={activeView} onChange={changeView} />
        {activeView === "map" ? <div id="dashboard-panel-map" className={`dashboard-workspace mobile-tab-${mobileTab}`} role="tabpanel" aria-labelledby="dashboard-tab-map" tabIndex={0}>
          <div id="mobile-panel-map" className={`dashboard-grid${!animalOnly && (territorial || areaRankingLevel) && query.isSuccess ? " has-ranking" : ""}`}>
          <section className="card map-card" aria-label="Exploração geográfica">
            <div className="map-heading">
              <div>
                {!animalOnly && mapLevel !== "BRAZIL_REGIONS" && (
                  <button
                    className="map-back"
                    type="button"
                    onClick={() => goBack()}
                    aria-label={`Voltar para ${mapLevel === "CAMPOS_NEIGHBORHOODS" || (mapLevel === "MUNICIPALITY_NEIGHBORHOODS" && !skipDistricts) ? "distritos" : skipDistricts || mapLevel === "CAMPOS_DISTRICTS" || mapLevel === "MUNICIPALITY_DISTRICTS" ? "municípios" : mapLevel === "RJ_MUNICIPALITIES" ? "estados" : "regiões"}`}
                  >
                    ← Voltar
                  </button>
                )}
                <div className="section-label">
                  {mapLevel === "CAMPOS_NEIGHBORHOODS"
                    ? "BAIRROS DA NOTIFICAÇÃO"
                    : mapLevel === "CAMPOS_DISTRICTS" || mapLevel === "MUNICIPALITY_DISTRICTS"
                      ? "DISTRITOS DA NOTIFICAÇÃO"
                      : municipal
                        ? animalOnly ? "MUNICÍPIO" : "MUNICÍPIOS"
                    : mapLevel === "BRAZIL_REGIONS"
                      ? "REGIÕES"
                      : "ESTADOS"}
                </div>
                <h2>{mapViews[mapLevel].title}</h2>
              </div>
              <span className="map-step">
                {animalOnly ? "Campos dos Goytacazes" : `${municipal ? "03" : mapLevel === "BRAZIL_REGIONS" ? "01" : "02"} / 03`}
              </span>
            </div>
            <GeographicMap
              level={mapLevel}
              selected={selectedGeography}
              items={items}
              dataStatus={
                query.isError
                  ? "error"
                  : query.isSuccess
                    ? "success"
                    : "loading"
              }
              onSelect={select}
              interactive={!animalOnly}
              onBack={!animalOnly && mapLevel !== "BRAZIL_REGIONS" ? goBack : undefined}
            />
            <div className="map-context" aria-live="polite">
              <strong>
                {selectedGeography?.name ??
                  (municipal
                    ? "Cobertura municipal parcial"
                    : "Navegação pelo território")}
              </strong>
              <p>{selectionInfo}</p>
              {query.data?.sourceExtractedAt && (
                <p className="data-lineage" role="status">
                  {animalOnly ? "Série animal publicada em " : "Dados SINAN extraídos em "}{new Date(query.data.sourceExtractedAt).toLocaleString("pt-BR")}.
                </p>
              )}
              {query.isSuccess && query.data.coverage.status === "PARTIAL" && (
                <p role="status">Cobertura territorial parcial: {query.data.coverage.unmappedNotificationsTotal} registros não puderam ser localizados no território oficial. Eles permanecem no total municipal.
                  {!animalOnly && query.data.coverage.unmappedNotificationsTotal === query.data.totalNotifications && " O SINAN entregou este recorte sem identificador de unidade suficiente para localizar o estabelecimento (por exemplo, sem nome, endereço ou coordenada utilizável)."}
                </p>
              )}
              {query.isSuccess && query.data.coverage.status === "AVAILABLE" && (
                <p role="status">{animalOnly ? "Série histórica agregada por município de notificação." : "Cobertura Nacional em tempo integral."}</p>
              )}
            </div>
          </section>
          <aside className="card desktop-panel">
            <FilterPanel {...panel} />
          </aside>
          {municipal && query.isSuccess && !animalOnly && <MunicipalityRanking items={items} onSelect={select} selected={selectedGeography} />}
          {areaRankingLevel && query.isSuccess && <TerritoryRanking level={areaRankingLevel} items={items} onSelect={select} selected={selectedGeography} />}
          {(mapLevel === "CAMPOS_DISTRICTS" || mapLevel === "MUNICIPALITY_DISTRICTS" || mapLevel === "CAMPOS_NEIGHBORHOODS" || mapLevel === "MUNICIPALITY_NEIGHBORHOODS") && query.isSuccess && (
            <TerritoryRanking level={mapLevel === "CAMPOS_DISTRICTS" || mapLevel === "MUNICIPALITY_DISTRICTS" ? "district" : "neighborhood"} items={items} onSelect={select} selected={selectedGeography} />
          )}
          </div>
          <div className="mobile-dashboard-panels">
          <section id="mobile-panel-filters" className="mobile-dashboard-panel card" role="tabpanel" aria-label="Filtros" hidden={mobileTab !== "filters"}>
            <FilterPanel {...panel} />
          </section>
          <section id="mobile-panel-ranking" className="mobile-dashboard-panel mobile-ranking-panel" role="tabpanel" aria-label="Ranking" hidden={mobileTab !== "ranking"}>
            {query.isSuccess && municipal && <MunicipalityRanking items={items} onSelect={select} selected={selectedGeography} />}
            {query.isSuccess && areaRankingLevel && <TerritoryRanking level={areaRankingLevel} items={items} onSelect={select} selected={selectedGeography} />}
            {query.isSuccess && (mapLevel === "CAMPOS_DISTRICTS" || mapLevel === "MUNICIPALITY_DISTRICTS" || mapLevel === "CAMPOS_NEIGHBORHOODS" || mapLevel === "MUNICIPALITY_NEIGHBORHOODS") && (
              <TerritoryRanking level={mapLevel === "CAMPOS_DISTRICTS" || mapLevel === "MUNICIPALITY_DISTRICTS" ? "district" : "neighborhood"} items={items} onSelect={select} selected={selectedGeography} />
            )}
            {!query.isSuccess && <p role="status">Carregando o ranking do recorte selecionado…</p>}
          </section>
          </div>
          <MobileDashboardNav activeTab={mobileTab} onChange={setMobileTab} rankingAvailable={rankingAvailable} />
        {territorial && (
          <div className="query-state" aria-live="polite">
            {query.isPending && (
              <p role="status">
                {filters.disease
                  ? "Carregando dados epidemiológicos…"
                  : "Selecione uma doença disponível para consultar."}
              </p>
            )}
            {query.isError && (
              <p role="alert">
                Não foi possível carregar os dados.{" "}
                <button onClick={() => void query.refetch()}>
                  Tentar novamente
                </button>
              </p>
            )}
            {query.isSuccess && !items.length && (
              <p>Sem registros para este recorte nos municípios cobertos.</p>
            )}
            {query.isSuccess && (
              <p>
                Total oficial do recorte: {selectedTotal === null ? "indisponível" : selectedTotal} notificações.
                {query.data.coverage.status === "PARTIAL" && ` Mapeadas no território: ${query.data.coverage.mappedNotificationsTotal}; não mapeadas: ${query.data.coverage.unmappedNotificationsTotal}.`}
              </p>
            )}
          </div>
        )}
        <footer>
          NSS / UENF{" "}
          <span>
            {animalOnly ? isDemo ? "Demonstração com dados sintéticos · Série histórica animal agregada por município" : "Fonte: série histórica de esporotricose · Agregação por município de notificação" : isProdMock ? `Dados reais agregados · Snapshot publicado em ${(metadata.data as { sourcePublishedAt?: string } | undefined)?.sourcePublishedAt?.slice(0, 10) ?? 'carregamento'} · Sem atualização em tempo real · Território da unidade notificadora, não residência` : isDemo
              ? "Demonstração com dados sintéticos · V1"
              : "Dados fornecidos pela API epidemiológica · V1"}
          </span>
        </footer>
        </div> : <DashboardAnalyticsViews activeView={activeView} status={query.isPending ? "loading" : query.isError ? "error" : "success"} items={items} totalNotifications={query.data?.totalNotifications} coverage={query.data?.coverage} onSelect={select} selected={selectedGeography} />}
      </main>
    </>
  );
}
