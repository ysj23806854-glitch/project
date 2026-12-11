import {
  handleEvaluateCandidates,
  type ApiRequest,
  type ApiResponse,
} from '../server/handlers';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return handleEvaluateCandidates(req, res);
}
