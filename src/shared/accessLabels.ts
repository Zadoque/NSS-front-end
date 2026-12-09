const permissions: Record<string, string> = {
  "map.human.view": "Consultar dados de saúde humana",
  "map.animal.view": "Consultar dados de saúde animal",
  USER_MANAGEMENT: "Gerenciar usuários",
  MUNICIPAL_UPLOAD: "Enviar dados municipais",
};
const roles: Record<string, string> = {
  ADMINISTRADOR: "Administrador", USUARIO_COMUM: "Usuário comum", CHEFE_GERAL: "Coordenação geral",
  AGENTE_EPIDEMIOLOGICO: "Agente de vigilância epidemiológica", REPRESENTANTE_CLINICA: "Representante de clínica",
  REPRESENTANTE_MUNICIPAL: "Representante municipal", ANALISTA_DADOS: "Analista de dados",
  ESCRITOR: "Editor de conteúdo", ESCRITOR_CHEFE: "Editor responsável",
};
export const permissionLabel = (value: string) => permissions[value] ?? value;
export const roleLabel = (value: string) => roles[value] ?? value;
