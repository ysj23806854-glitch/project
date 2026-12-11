import { handleHealth, type ApiRequest, type ApiResponse } from '../server/handlers';

export default function handler(req: ApiRequest, res: ApiResponse) {
  return handleHealth(req, res);
}
