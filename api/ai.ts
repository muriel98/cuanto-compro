import { handleAiRequest } from '../server/ai'

export default {
  fetch(request: Request): Promise<Response> {
    return handleAiRequest(request, process.env)
  },
}
