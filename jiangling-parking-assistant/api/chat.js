// Vercel Edge Function: proxies chat requests to Dify, streaming the response back.
// The Dify secret API key lives only in the DIFY_API_KEY environment variable on the
// server — it is never sent to the browser.
export const config = { runtime: 'edge' };

const DIFY_API_BASE = process.env.DIFY_API_BASE || 'https://api.dify.ai/v1';

export default async function handler(request) {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const apiKey = process.env.DIFY_API_KEY;
  if (!apiKey) {
    return json(
      { error: '服务端未配置 DIFY_API_KEY，请在部署环境变量中设置后重试。' },
      500
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: '请求体格式错误' }, 400);
  }

  const { query, conversationId, user, inputs } = body || {};
  if (!query || typeof query !== 'string') {
    return json({ error: '缺少 query 参数' }, 400);
  }

  let upstream;
  try {
    upstream = await fetch(`${DIFY_API_BASE}/chat-messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: inputs || {},
        query,
        response_mode: 'streaming',
        conversation_id: conversationId || '',
        user: user || 'anonymous',
      }),
    });
  } catch (err) {
    return json({ error: '无法连接到 Dify 服务，请稍后重试。' }, 502);
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => '');
    return json({ error: `Dify 接口返回错误 (${upstream.status})`, detail }, upstream.status || 502);
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
