const configuredSource = import.meta.env?.VITE_DATA_SOURCE;
const useMocks = import.meta.env?.VITE_USE_MOCKS;

export const isProdMock = import.meta.env?.MODE === "prod-mock";
export const isLocalMock = Boolean(import.meta.env) && !import.meta.env?.PROD &&
  (configuredSource ? configuredSource === "mock" : useMocks !== "false");
export const isDemo = isProdMock || isLocalMock;
