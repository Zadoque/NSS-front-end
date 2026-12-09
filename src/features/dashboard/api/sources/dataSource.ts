import { mockDataSource } from "./mockDataSource";
import { apiDataSource } from "./apiDataSource";
import { staticDataSource } from "./staticDataSource";
import { isDemo, isProdMock } from "../../../../shared/api/runtime";
export { isDemo, isProdMock };
export const dataSource = isProdMock ? staticDataSource : isDemo ? mockDataSource : apiDataSource;
