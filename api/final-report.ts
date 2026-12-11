import {
  handleFinalReport,
  type ApiRequest,
  type ApiResponse,
} from '../server/handlers';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return handleFinalReport(req, res);
}
