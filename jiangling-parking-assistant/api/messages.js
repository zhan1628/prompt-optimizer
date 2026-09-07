// Vercel Edge Function: fetches conversation history from Dify for the sidebar.
export const config = { runtime: 'edge' };

const DIFY_API_BASE = process.env.DIFY_API_BASE || 'https://api.dify.ai/v1';

export default async function handler(request) {
  const apiKey = process.env.DIFY_API_KEY;
  if (!apiKey) {
    return json({ error: '服务端未配置 DIFY_API_KEY' }, 500);
  }

  const url = new URL(request.url);
  const conversationId = url.searchParams.get('conversation_id');
  const user = url.searchParams.get('user') || 'anonymous';

  if (!conversationId) {
    return json({ data: [] }, 200);
  }

  let upstream;
  try {
    upstream = await fetch(
      `${DIFY_API_BASE}/messages?conversation_id=${encodeURIComponent(conversationId)}&user=${encodeURIComponent(
        user
      )}&limit=50`,
      { headers: { Authorization: `Bearer ${apiKey}` } }
    );
  } catch (err) {
    return json({ error: '无法连接到 Dify 服务，请稍后重试。' }, 502);
  }

  const data = await upstream.text();
  return new Response(data, {
    status: upstream.status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
