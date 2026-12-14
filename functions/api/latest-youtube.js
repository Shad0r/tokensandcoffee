const CHANNEL_ID = 'UCsd3JLTAY7c_QAt24cAuXHw';
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function pick(text, re) {
  const m = text.match(re);
  return m ? decodeEntities(m[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim()) : '';
}

function parseFeed(xml) {
  const entries = xml.split('<entry>').slice(1).map(x => x.split('</entry>')[0]);
  return entries.slice(0, 8).map(entry => {
    const videoId = pick(entry, /<yt:videoId>([^<]+)<\/yt:videoId>/);
    const title = pick(entry, /<title>([\s\S]*?)<\/title>/);
    const description = pick(entry, /<media:description>([\s\S]*?)<\/media:description>/);
    const published = pick(entry, /<published>([^<]+)<\/published>/);
    return {
      videoId,
      title,
      description,
      published,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
    };
  }).filter(v => v.videoId && v.title);
}

export async function onRequest() {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'public, max-age=300, s-maxage=1800',
    'Content-Type': 'application/json; charset=utf-8'
  };
  try {
    const response = await fetch(FEED_URL, { headers: { 'user-agent': 'TokensAndCoffee/1.0' } });
    if (!response.ok) throw new Error(`YouTube feed returned ${response.status}`);
    const xml = await response.text();
    const videos = parseFeed(xml);
    return new Response(JSON.stringify({ ok: true, channelId: CHANNEL_ID, videos }), { status: 200, headers });
  } catch (error) {
    return new Response(JSON.stringify({ ok: false, error: 'latest_youtube_unavailable' }), {
      status: 502,
      headers: { ...headers, 'Cache-Control': 'no-store' }
    });
  }
}
