export const defaultConfig = {
  title: 'ONE FRIDAY FIGHTS — ШУУД ДАМЖУУЛАЛТ',
  streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCiormkJpPRu2IVfHA24AaNQ'
};

export function parseSource(value, siteHost = '') {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('HTTPS холбоос оруулна уу.');
  }

  const host = url.hostname.replace(/^(www|m)\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  const src = url.href;
  const frame = (src, trusted = true) => ({ type: 'frame', src, trusted });

  // This player requires an ordinary cross-origin iframe.
  if (url.origin === 'https://prodigyliquise.ddns.net' && url.pathname === '/f7el1d40-2328') {
    return frame(src);
  }

  if (['youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) {
    const [page, video] = parts;
    const id = host === 'youtu.be' ? page
      : page === 'watch' ? url.searchParams.get('v')
      : ['live', 'shorts', 'embed'].includes(page) ? video : null;
    if (/^[\w-]{11}$/.test(id ?? '')) {
      return frame('https://www.youtube.com/embed/' + id + '?autoplay=1&rel=0');
    }
    if (page === 'embed' && video === 'live_stream' && /^UC[\w-]{22}$/.test(url.searchParams.get('channel') ?? '')) {
      return frame('https://www.youtube.com/embed/live_stream?channel=' + url.searchParams.get('channel') + '&autoplay=1');
    }
    return { type: 'external' };
  }

  if (['facebook.com', 'web.facebook.com', 'fb.watch'].includes(host)) {
    if (url.pathname === '/plugins/video.php') return frame(src);
    return frame('https://www.facebook.com/plugins/video.php?' + new URLSearchParams({
      href: src, show_text: 'false', autoplay: 'true', allowfullscreen: 'true'
    }));
  }

  if (['t.me', 'telegram.me'].includes(host)) {
    const [channel, post] = parts[0] === 's' ? parts.slice(1) : parts;
    if (/^[a-zA-Z][\w]{3,}$/.test(channel ?? '') && /^\d+$/.test(post ?? '')) {
      return frame('https://t.me/' + channel + '/' + post + '?embed=1');
    }
    return { type: 'external' };
  }

  if (host === 'twitch.tv' && siteHost) {
    const [page, id] = parts;
    if (page === 'videos' && /^\d+$/.test(id ?? '')) {
      return frame('https://player.twitch.tv/?' + new URLSearchParams({ video: 'v' + id, parent: siteHost }));
    }
    if (parts.length === 1 && /^[\w]+$/.test(page)) {
      return frame('https://player.twitch.tv/?' + new URLSearchParams({ channel: page, parent: siteHost }));
    }
  }

  if (host === 'vimeo.com' && /^\d+$/.test(parts[0] ?? '')) {
    const player = new URL('https://player.vimeo.com/video/' + parts[0]);
    if (parts[1]) player.searchParams.set('h', parts[1]);
    return frame(player.href);
  }
  if (host === 'player.vimeo.com') return frame(src);

  if (/\.m3u8$/i.test(url.pathname)) return { type: 'hls', src };
  if (/\.(mp4|webm|ogv|ogg|mp3|m4v)$/i.test(url.pathname)) return { type: 'video', src };
  return frame(src, false);
}
