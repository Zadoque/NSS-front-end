export type LegalSection = {
  title: string;
  paragraphs?: string[];
  items?: string[];
  links?: { label: string; href: string }[];
};

export type LegalDocument = {
  updatedAt: string;
  introduction: string;
  sections: LegalSection[];
};

export const legalDocuments: Record<"privacidade" | "termos", LegalDocument> = {
  privacidade: {
    updatedAt: "9 de dezembro de 2026",
    introduction: "Esta política explica, em linguagem simples, quais informações a plataforma NSS pode tratar e como elas são usadas.",
    sections: [
      {
        title: "Quem somos",
        paragraphs: [
          "O Núcleo de Situação de Saúde (NSS) é vinculado à Universidade Estadual do Norte Fluminense Darcy Ribeiro (UENF). Esta política se aplica às páginas, painéis e serviços de acesso oferecidos pela plataforma.",
          "Para tratar de privacidade, use os canais institucionais da UENF e indique que o pedido é sobre a plataforma NSS.",
        ],
        links: [{ label: "Canais oficiais de atendimento da UENF", href: "https://carta.uenf.br/telefones" }],
      },
      {
        title: "Informações que podem ser usadas",
        paragraphs: [
          "O e-mail identifica a conta e é usado para permitir o acesso. Quando necessário, também recebe convites, instruções de primeiro acesso, recuperação de senha e avisos relacionados à conta.",
          "Para administrar uma conta, a plataforma também pode guardar nome, situação, funções e áreas de acesso. Quando alguém solicita acesso, podemos tratar os dados preenchidos no pedido, como nome, e-mail, instituição e justificativa. Outros formulários podem registrar as informações necessárias para a finalidade indicada na própria tela.",
          "Registros técnicos de acesso e segurança podem ser mantidos para proteger as contas, investigar falhas e manter o serviço funcionando. Os painéis epidemiológicos exibem informações agregadas, conforme a fonte e as permissões de acesso.",
        ],
      },
      {
        title: "Para que usamos essas informações",
        items: [
          "Identificar a conta e controlar os acessos autorizados.",
          "Enviar convites, confirmações e instruções de recuperação de conta.",
          "Analisar pedidos de acesso e registrar decisões administrativas.",
          "Receber e acompanhar os formulários disponibilizados pela plataforma.",
          "Proteger o serviço, prevenir uso indevido e corrigir problemas técnicos.",
        ],
      },
      {
        title: "Proteção de senhas e contas",
        paragraphs: [
          "A plataforma protege as senhas com criptografia. Nunca envie sua senha por e-mail nem a compartilhe com outras pessoas.",
          "A sessão usa mecanismos de segurança do navegador. Se você acessar a plataforma em um dispositivo compartilhado, encerre a sessão e evite salvar a senha nesse dispositivo.",
        ],
      },
      {
        title: "Informações guardadas no navegador",
        paragraphs: [
          "Ao entrar, o navegador pode guardar informações de sessão e uma cópia temporária de respostas agregadas do painel. Isso reduz consultas repetidas e ajuda a página a carregar mais rápido. Essa cópia fica associada à conta e aos filtros consultados e segue uma janela diária que começa às 2h, no horário de Brasília.",
          "Essas informações ficam no próprio navegador. Você pode removê-las apagando os dados do site nas configurações do navegador; essa limpeza também pode encerrar sua sessão. A demonstração local usa dados sintéticos e não deve receber dados reais.",
        ],
      },
      {
        title: "Compartilhamento e prazo de guarda",
        paragraphs: [
          "O acesso a informações de conta e pedidos é limitado às pessoas autorizadas para suas funções. Dados podem ser tratados por serviços necessários à operação da plataforma ou compartilhados quando houver obrigação legal, sempre conforme a finalidade aplicável.",
          "As informações são mantidas pelo período necessário para prestar o serviço, proteger a plataforma e cumprir regras legais e administrativas de guarda. O prazo pode variar conforme o tipo de registro.",
        ],
      },
      {
        title: "Seus direitos",
        paragraphs: [
          "A Lei Geral de Proteção de Dados (LGPD) prevê direitos como confirmar se há tratamento de dados, consultar e corrigir informações, pedir bloqueio ou eliminação quando cabível, obter informações sobre compartilhamento e revogar consentimento quando essa for a base usada. Alguns registros podem precisar ser mantidos por obrigação legal ou administrativa.",
          "Para encaminhar um pedido, procure os canais oficiais da UENF e informe que ele se refere ao NSS. A ANPD apresenta uma explicação dos direitos previstos na LGPD.",
        ],
        links: [
          { label: "Direitos dos titulares — ANPD", href: "https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados-1/direito-dos-titulares" },
          { label: "Lei Geral de Proteção de Dados — texto oficial", href: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm" },
        ],
      },
    ],
  },
  termos: {
    updatedAt: "9 de dezembro de 2026",
    introduction: "Ao usar as páginas públicas ou entrar nos painéis, observe estas regras e as permissões associadas à sua conta.",
    sections: [
      {
        title: "Uso da plataforma",
        paragraphs: [
          "Use o NSS para consultar informações de saúde e realizar as atividades autorizadas para sua conta. Não tente acessar áreas, contas ou dados sem permissão, interferir no funcionamento do serviço ou contornar controles de segurança.",
          "A conta é individual. Você é responsável por manter suas credenciais protegidas, usar um e-mail sob seu controle e avisar a instituição se suspeitar que outra pessoa acessou sua conta.",
        ],
      },
      {
        title: "Pesquisas acadêmicas",
        paragraphs: [
          "A pessoa pesquisadora é responsável por definir e justificar a finalidade acadêmica do uso das informações, obter as autorizações e aprovações éticas necessárias, respeitar as regras da instituição e da fonte dos dados e proteger qualquer informação que baixar ou utilizar fora do NSS.",
          "Não tente identificar pessoas a partir de combinações de dados agregados, não use as informações para finalidade incompatível com a autorização recebida e cite as fontes e limitações dos dados em trabalhos e apresentações. A autorização de acesso ao painel, por si só, não substitui aprovação de comitê de ética, autorização institucional ou outras exigências da pesquisa.",
          "A responsabilidade de cada pesquisador por sua pesquisa não elimina as obrigações legais da UENF e dos demais agentes que tratam dados pessoais.",
        ],
      },
      {
        title: "Como interpretar os indicadores",
        items: [
          "Uma notificação não significa necessariamente um caso confirmado.",
          "Ausência de publicação não significa zero ocorrência.",
          "A localização pode representar a unidade notificadora, e não o local de residência ou de infecção.",
          "Compare resultados considerando a fonte, o período, a cobertura e as limitações apresentadas no painel.",
        ],
      },
      {
        title: "Conta e senha",
        paragraphs: [
          "O e-mail identifica sua conta e pode receber mensagens necessárias para acesso e recuperação. A plataforma protege as senhas com criptografia. Você não deve compartilhar sua senha nem permitir que outra pessoa use sua conta.",
        ],
      },
      {
        title: "Disponibilidade e atualização",
        paragraphs: [
          "Os dados dependem de publicação e atualização pelas fontes responsáveis. O NSS pode atualizar, corrigir ou suspender temporariamente partes da plataforma para manutenção, segurança ou correção de informações.",
          "Os painéis apoiam consulta e pesquisa; não substituem avaliação profissional, investigação epidemiológica, orientação clínica nem as bases oficiais de origem.",
        ],
      },
      {
        title: "Dúvidas e mudanças",
        paragraphs: [
          "Estes termos podem ser atualizados quando a plataforma ou suas regras mudarem. A data no início do documento indica a revisão mais recente. Para dúvidas, procure os canais oficiais da UENF e identifique o assunto como relacionado ao NSS.",
        ],
        links: [{ label: "Canais oficiais de atendimento da UENF", href: "https://carta.uenf.br/telefones" }],
      },
    ],
  },
};
