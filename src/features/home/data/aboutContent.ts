export const aboutSections = [
  { id: "nucleo", title: "O núcleo" },
  { id: "historia", title: "História" },
  { id: "instituicoes", title: "Vinculação institucional" },
  { id: "equipe", title: "Equipe" },
  { id: "metodologia", title: "Como processamos os dados" },
  { id: "transparencia", title: "Contato e transparência" },
] as const;

export const aboutMission =
  "Produzir, integrar, analisar e comunicar informações estratégicas em saúde com métodos científicos, epidemiológicos, tecnológicos e de gestão, apoiando a vigilância, o planejamento, a pesquisa, o ensino, a extensão e decisões baseadas em evidências.";

export const aboutDescription =
  "A Sala de Situação é um núcleo permanente de produção e gestão do conhecimento. O trabalho interdisciplinar transforma dados em informação e conhecimento para apoiar decisões; sua atuação considera a Saúde Única e integra saúde humana, animal e meio ambiente quando pertinente.";

export const aboutHistory = [
  "O Manual de Organização, Funcionamento e Gestão da Sala de Situação de Saúde, versão de agosto de 2026, identifica a Universidade Estadual do Norte Fluminense Darcy Ribeiro (UENF) como instituição e o Laboratório de Sanidade Animal (LSA) como unidade. O documento situa a iniciativa nas áreas de saúde, vigilância, epidemiologia, ciência de dados e gestão.",
  "O manual apresenta a Sala como núcleo permanente de produção de conhecimento, com equipes multidisciplinares, e não apenas como um espaço físico. Ele não informa a data de criação do NSS; por isso, esta página não atribui uma data de fundação.",
];

export const aboutVision =
  "Consolidar-se como referência institucional em inteligência em saúde, vigilância epidemiológica, análise de dados e integração Saúde Única, contribuindo para a produção científica e para o enfrentamento oportuno de problemas de saúde.";

export const aboutPrinciples = [
  "Rigor científico", "Ética profissional", "Transparência", "Proteção de dados",
  "Confiabilidade da informação", "Interdisciplinaridade", "Trabalho colaborativo",
  "Saúde Única", "Equidade", "Oportunidade da informação", "Decisão baseada em evidências",
  "Melhoria contínua",
] as const;

type Institution = { name: string; fullName: string; logo?: string; note?: string };
type InstitutionalGroup = { title: string; institutions: Institution[] };

export const institutionalGroups: InstitutionalGroup[] = [
  {
    title: "Universidades relacionadas",
    institutions: [
      {
        name: "UENF",
        fullName: "Universidade Estadual do Norte Fluminense Darcy Ribeiro",
        logo: "uenf.png",
      },
    ],
  },
  {
    title: "Pró-reitorias",
    institutions: [
      { name: "PROPPG", fullName: "Pró-Reitoria de Pesquisa e Pós-Graduação", logo: "proppg.png" },
      { name: "PROEX", fullName: "Pró-Reitoria de Extensão", logo: "proex.webp" },
      { name: "PROAC", fullName: "Pró-Reitoria de Assuntos Comunitários", logo: "proac.webp" },
    ],
  },
  {
    title: "Centros",
    institutions: [
      { name: "CCTA", fullName: "Centro de Ciências e Tecnologias Agropecuárias", logo: "ccta.webp" },
      { name: "CCT", fullName: "Centro de Ciência e Tecnologia", logo: "cct.webp", note: "Marca comemorativa e fotografia conforme o material recebido." },
      { name: "CBB", fullName: "Centro de Biociências e Biotecnologia", logo: "cbb.jpeg" },
    ],
  },
  {
    title: "Laboratórios",
    institutions: [
      { name: "LSA", fullName: "Laboratório de Sanidade Animal", logo: "lsa.webp" },
      { name: "LCCOMP", fullName: "Laboratório de Ciências da Computação" },
      { name: "LBR", fullName: "Laboratório de Biologia do Reconhecer", logo: "lbr.webp" },
      { name: "LAMET", fullName: "Laboratório de Meteorologia", logo: "lamet.png" },
    ],
  },
  {
    title: "Núcleo",
    institutions: [
      { name: "NSS", fullName: "Núcleo de Situação de Saúde", logo: "nss-logo.svg" },
    ],
  },
  {
    title: "Apoiadores",
    institutions: [
      {
        name: "UnB",
        fullName: "Universidade de Brasília",
        logo: "unb.webp",
        note: "Instituição distinta da UENF, sem subordinação administrativa a ela.",
      },
    ],
  },
];

export const dataSources = [
  {
    title: "SINAN — Sistema de Informação de Agravos de Notificação",
    description:
      "Sistema do Ministério da Saúde que reúne registros de doenças e agravos notificados à vigilância em saúde. A disponibilidade varia conforme agravo, período e publicação da fonte.",
    links: [{ label: "DATASUS", href: "https://datasus.saude.gov.br/" }, { label: "Portal SINAN", href: "https://portalsinan.saude.gov.br/" }],
  },
  {
    title: "CNES — Cadastro Nacional de Estabelecimentos de Saúde",
    description:
      "Cadastro de referência dos estabelecimentos de saúde. Quando disponível, o código da unidade notificadora pode ser relacionado ao estabelecimento e ao seu município. A unidade que notificou não representa necessariamente a residência da pessoa.",
    links: [{ label: "Consultar o CNES", href: "https://cnes.datasus.gov.br/" }],
  },
  {
    title: "IBGE — Instituto Brasileiro de Geografia e Estatística",
    description:
      "Referência para códigos oficiais de municípios e divisões territoriais. Limites locais são usados apenas quando validados para o recorte consultado.",
    links: [{ label: "Acessar o IBGE", href: "https://www.ibge.gov.br/" }],
  },
] as const;

// Static copy of the NSS-pipeline human SINAN catalog used by the prototype.
export const sinanCatalog = [
  ["DENG", "Dengue"], ["CHIK", "Chikungunya"], ["ZIKA", "Zika"], ["TUBE", "Tuberculose"],
  ["HANS", "Hanseníase"], ["HEPA", "Hepatites virais"], ["SIFA", "Sífilis adquirida"], ["SIFC", "Sífilis congênita"],
  ["LEPT", "Leptospirose"], ["MENI", "Meningite"], ["FMAC", "Febre maculosa"], ["TOXC", "Toxoplasmose congênita"],
  ["TOXG", "Toxoplasmose gestacional"], ["ACBI", "Acidente de trabalho com material biológico"], ["ACGR", "Acidente de trabalho"],
  ["ANIM", "Acidente por animais peçonhentos"], ["ANTR", "Atendimento antirrábico"], ["BOTU", "Botulismo"],
  ["CANC", "Câncer relacionado ao trabalho"], ["CHAG", "Doença de Chagas aguda"], ["ESQU", "Esquistossomose"],
  ["COLE", "Cólera"], ["COQU", "Coqueluche"], ["DERM", "Dermatoses ocupacionais"], ["DIFT", "Difteria"],
  ["EXAN", "Doenças exantemáticas"], ["FTIF", "Febre tifoide"], ["HANT", "Hantavirose"], ["IEXO", "Intoxicação exógena"],
  ["INFL", "Influenza pandêmica"], ["LEIV", "Leishmaniose visceral"], ["LTAN", "Leishmaniose tegumentar americana"],
  ["LERD", "LER/Dort"], ["MALA", "Malária"], ["MENT", "Transtornos mentais relacionados ao trabalho"],
  ["NTRA", "Notificação de tracoma"], ["PAIR", "Perda auditiva por ruído relacionada ao trabalho"],
  ["PFAN", "Paralisia flácida aguda"], ["PNEU", "Pneumoconioses relacionadas ao trabalho"], ["PEST", "Peste"],
  ["RAIV", "Raiva"], ["SDTA", "Surto de doenças transmitidas por alimentos"], ["SRC", "Síndrome da rubéola congênita"],
  ["SIFG", "Sífilis em gestante"], ["TETA", "Tétano acidental"], ["TETN", "Tétano neonatal"],
  ["TRAC", "Inquérito de tracoma"], ["VARC", "Varicela"], ["VIOL", "Violência doméstica, sexual ou outras violências"],
] as const;

export const processingSteps = [
  {
    title: "Obtenção das notificações",
    description:
      "Consultamos as bases disponibilizadas pelas fontes e selecionamos os agravos e períodos publicados. Os registros podem ser atualizados pela fonte ao longo do tempo.",
  },
  {
    title: "Conferência e organização",
    description:
      "Conferimos datas, códigos territoriais e consistência dos campos conforme as regras da fonte. Campos ausentes ou inconsistentes não são preenchidos por estimativa.",
  },
  {
    title: "Identificação da unidade notificadora",
    description:
      "Quando o registro humano informa o CNES da unidade notificadora, relacionamos o código ao cadastro de estabelecimentos. Essa localização pode representar a unidade que registrou a notificação, não o local de residência ou infecção.",
  },
  {
    title: "Associação ao território",
    description:
      "Padronizamos códigos municipais com a referência do IBGE. Distritos e bairros só são usados quando seus limites estão disponíveis e validados; caso contrário, o resultado permanece no nível municipal ou é marcado como não mapeado.",
  },
  {
    title: "Reunião dos indicadores",
    description:
      "Agrupamos notificações por agravo, período e território e, quando a fonte permite, por sexo e faixa etária. Conferimos totais, cobertura e limitações de cada conjunto.",
  },
  {
    title: "Publicação e atualização",
    description:
      "Resultados agregados identificam fonte, período, cobertura e data de publicação. Atualizações substituem o recorte correspondente para evitar somar novamente notificações já contabilizadas.",
  },
] as const;

export const animalMethodology = [
  "A série histórica de esporotricose animal é organizada por data e município de notificação e, quando disponíveis, por espécie, sexo e faixa etária. Registros sem idade informada permanecem nos totais; não inferimos bairros ou distritos sem validação na fonte.",
  "A série histórica e as notificações clínicas verificadas são fontes distintas e não devem ser somadas automaticamente. A localização da clínica não é usada para inferir a residência do animal.",
] as const;

export const interpretationNotes = [
  "Notificação não significa automaticamente caso confirmado.",
  "Na saúde humana, a unidade notificadora não demonstra necessariamente onde a pessoa mora ou contraiu a doença.",
  "Ausência de publicação não significa zero; considere o período e a cobertura disponíveis.",
  "Compare apenas indicadores com fontes, recortes e definições compatíveis.",
] as const;
