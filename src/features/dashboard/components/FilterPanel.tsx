import { useId } from "react";
import { isProdMock } from "../api/sources/dataSource";
import type { EpidemiologyFilters } from "../domain/epidemiologyTypes";
import { MapLegend } from "./MapLegend";
export type FilterPanelProps = {
  filters: EpidemiologyFilters;
  onChange: (filters: EpidemiologyFilters) => void;
  diseases: string[];
  diseasesLoading: boolean;
  diseasesError: boolean;
  retryDiseases: () => void;
  selectionName: string;
  selectionInfo: string;
  demo: boolean;
  municipal: boolean;
  availableYears: number[];
  diseaseAvailableYears: number[];
  unavailableYear: boolean;
  availableMonths: number[];
  availableMonthsKnown?: boolean;
  disableMonth?: boolean;
  hideMonth?: boolean;
  hideDemographics?: boolean;
  lockDisease?: boolean;
};
const months = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const diseaseNames: Record<string, string> = {
  TST: "Teste sintético de cobertura",
  DENG: "Dengue",
  CHIK: "Chikungunya",
  ZIKA: "Zika",
  TUBE: "Tuberculose",
  HANS: "Hanseníase",
  HEPA: "Hepatites virais",
  SIFA: "Sífilis adquirida",
  SIFC: "Sífilis congênita",
  SIFG: "Sífilis em gestante",
  LEPT: "Leptospirose",
  MENI: "Meningite",
  FMAC: "Febre maculosa",
  TOXC: "Toxoplasmose congênita",
  ESPORO: "Esporotricose histórica · dados animais",
  TOXG: "Toxoplasmose gestacional",
  ACBI: "Acidente de trabalho com material biológico",
  ACGR: "Acidente de trabalho",
  ANIM: "Acidente por animais peçonhentos",
  ANTR: "Atendimento antirrábico",
  BOTU: "Botulismo",
  CANC: "Câncer relacionado ao trabalho",
  CHAG: "Doença de Chagas aguda",
  ESQU: "Esquistossomose",
  COLE: "Cólera",
  COQU: "Coqueluche",
  DERM: "Dermatoses ocupacionais",
  DIFT: "Difteria",
  EXAN: "Doenças exantemáticas",
  FTIF: "Febre tifoide",
  HANT: "Hantavirose",
  IEXO: "Intoxicação exógena",
  INFL: "Influenza pandêmica",
  LEIV: "Leishmaniose visceral",
  LTAN: "Leishmaniose tegumentar americana",
  LERD: "LER/Dort",
  MALA: "Malária",
  MENT: "Transtornos mentais relacionados ao trabalho",
  NTRA: "Notificação de tracoma",
  PAIR: "Perda auditiva por ruído relacionada ao trabalho",
  PFAN: "Paralisia flácida aguda",
  PNEU: "Pneumoconioses relacionadas ao trabalho",
  PEST: "Peste",
  RAIV: "Raiva",
  SDTA: "Surto de doenças transmitidas por alimentos",
  SRC: "Síndrome da rubéola congênita",
  TETA: "Tétano acidental",
  TETN: "Tétano neonatal",
  TRAC: "Inquérito de tracoma",
  VARC: "Varicela",
  VIOL: "Violência doméstica, sexual ou outras violências",
};

function diseaseLabel(code: string) {
  return `${diseaseNames[code] ?? code} · ${code}`;
}
export function FilterPanel({
  municipal,
  filters,
  onChange,
  diseases,
  diseasesLoading,
  diseasesError,
  retryDiseases,
  selectionName,
  selectionInfo,
  demo,
  availableYears,
  diseaseAvailableYears,
  unavailableYear,
  availableMonths,
  availableMonthsKnown = false,
  disableMonth = false,
  hideMonth = false,
  hideDemographics = false,
  lockDisease = false,
}: FilterPanelProps) {
  const id = useId();
  return (
    <div className="panel-content">
      <div className="section-label">RECORTE EPIDEMIOLÓGICO</div>
      <h2>Filtros e informações</h2>
      {diseasesError && (
        <p role="alert">
          Falha ao listar doenças.{" "}
          <button onClick={retryDiseases}>Tentar novamente</button>
        </p>
      )}
      {!diseasesLoading && !diseasesError && diseases.length === 0 && (
        <p role="status">Nenhuma doença disponível.</p>
      )}
      <label htmlFor={`${id}-disease`}>Doença</label>
      <select
        id={`${id}-disease`}
        className="disease-select"
        value={filters.disease}
        title={filters.disease ? diseaseLabel(filters.disease) : undefined}
        disabled={lockDisease || diseasesLoading || diseasesError || !diseases.length}
        onChange={(e) => onChange({ ...filters, disease: e.target.value, ...(e.target.value === "ESPORO" ? { year: "ALL", month: "ALL" } : {}) })}
      >
        {!diseases.length && (
          <option value="">
            {diseasesLoading ? "Carregando…" : "Indisponível"}
          </option>
        )}
        {diseases.map((d) => (
          <option key={d} value={d}>
            {diseaseLabel(d)}
          </option>
        ))}
      </select>
      {filters.disease === "ESPORO" && <p className="text-sm text-slate-600" role="status">Série histórica de esporotricose por município. Não corresponde às notificações clínicas veterinárias.</p>}
      <div className={`filter-period${hideMonth ? " grid-cols-1" : ""}`}>
        <div>
          <label htmlFor={`${id}-year`}>Ano</label>
          <select
            id={`${id}-year`}
            value={filters.year}
            onChange={(e) =>
              onChange({
                ...filters,
                year: e.target.value === "ALL" ? "ALL" : Number(e.target.value),
                month: "ALL",
              })
            }
          >
            <option value="ALL">Todos os anos</option>
            {availableYears.map((y) => (
              <option key={y} value={y} disabled={!diseaseAvailableYears.includes(y)}>
                {diseaseAvailableYears.includes(y) ? y : `${y} — SINAN Indisponível`}
              </option>
            ))}
          </select>
        </div>
        {!hideMonth && <div>
          <label htmlFor={`${id}-month`}>Mês</label>
          <select
            id={`${id}-month`}
            value={filters.month}
            disabled={disableMonth || unavailableYear || (availableMonthsKnown && availableMonths.length === 0)}
            onChange={(e) =>
              onChange({
                ...filters,
                month: e.target.value === "ALL" ? "ALL" : Number(e.target.value),
              })
            }
          >
            <option value="ALL">Todos os meses · total do ano</option>
            {availableMonths.map((month) => (
              <option key={month} value={month}>
                {months[month - 1]}
              </option>
            ))}
            {!availableMonthsKnown && !availableMonths.length && months.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          {disableMonth && <p className="text-sm text-slate-600">Selecione um ano para ver os meses publicados.</p>}
        </div>}
      </div>
      {!hideDemographics && <div className="filter-period">
        <div>
          <label htmlFor={`${id}-sex`}>Sexo</label>
          <select id={`${id}-sex`} value={filters.sex ?? "ALL"} onChange={(e) => onChange({ ...filters, ...(e.target.value === "ALL" ? { sex: undefined } : { sex: e.target.value as "M" | "F" }) })}>
            <option value="ALL">Todos (M + F + I)</option>
            <option value="M">Masculino</option>
            <option value="F">Feminino</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-age`}>Faixa etária</label>
          <select id={`${id}-age`} value={filters.ageBand ?? "ALL"} onChange={(e) => onChange({ ...filters, ...(e.target.value === "ALL" ? { ageBand: undefined } : { ageBand: e.target.value as EpidemiologyFilters["ageBand"] }) })}>
            <option value="ALL">Todas</option>
            <option value="LT1">&lt;1</option><option value="01_04">1–4</option><option value="05_09">5–9</option><option value="10_14">10–14</option><option value="15_19">15–19</option><option value="20_39">20–39</option><option value="40_59">40–59</option><option value="60_64">60–64</option><option value="65_69">65–69</option><option value="70_74">70–74</option><option value="75_79">75–79</option><option value="80_PLUS">80+</option>
          </select>
        </div>
      </div>}
      <section className="selection" aria-live="polite">
        <div className="section-label">LOCALIZAÇÃO SELECIONADA</div>
        <h3>{selectionName}</h3>
        <p>{selectionInfo}</p>
      </section>
      <MapLegend municipal={municipal} />
      {demo && (
        <p className="demo-note">
          <strong>{isProdMock ? 'SNAPSHOT REAL' : 'DEMO'}</strong> {isProdMock ? 'Dados reais agregados, publicados estaticamente. O território é o da unidade notificadora, não o de residência.' : 'Dados sintéticos para demonstração. Não são estatísticas reais.'}
        </p>
      )}
    </div>
  );
}
