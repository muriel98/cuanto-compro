import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { ACCESS_CODE_HEADER } from './src/ai/contract'
import { handleAiRequest, type AiEnv } from './server/ai'

const AI_ROUTE = '/api/ai'

function forwardedHeaders(req: IncomingMessage): Record<string, string> {
  const code = req.headers[ACCESS_CODE_HEADER]
  return {
    'content-type': 'application/json',
    ...(typeof code === 'string' ? { [ACCESS_CODE_HEADER]: code } : {}),
  }
}

function aiApi(env: AiEnv): Plugin {
  const middleware = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.url?.split('?')[0] !== AI_ROUTE) return next()
    const chunks: Buffer[] = []
    for await (const chunk of req) chunks.push(chunk as Buffer)
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
    const response = await handleAiRequest(
      new Request(`http://localhost${AI_ROUTE}`, {
        method: req.method,
        headers: forwardedHeaders(req),
        body: hasBody ? Buffer.concat(chunks) : undefined,
      }),
      env,
    )
    res.statusCode = response.status
    response.headers.forEach((value, key) => res.setHeader(key, value))
    res.end(Buffer.from(await response.arrayBuffer()))
  }

  return {
    name: 'ai-api',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), aiApi(loadEnv(mode, process.cwd(), ''))],
  test: { environment: 'node', include: ['src/**/*.test.ts', 'server/**/*.test.ts'] },
}))
