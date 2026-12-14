import { handleAiRequest } from '../server/ai.js'

export default {
  fetch(request: Request): Promise<Response> {
    return handleAiRequest(request, process.env)
  },
}
