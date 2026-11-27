import { readFile, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
};

export function serveClient(dist) {
  return async (request, pathname) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return null;
    const page = pathname === '/' || pathname === '/admin' || pathname === '/admin/';
    const asset = /^\/(?:assets|images)\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*$/.test(pathname);
    if (!page && !asset) return null;
    const file = page ? '/index.html' : pathname;
    const type = mime[extname(file)];
    if (!type) return null;

    try {
      const path = join(dist, file);
      const details = await stat(path);
      if (!details.isFile()) return null;
      const content = request.method === 'HEAD' ? null : await readFile(path);
      return new Response(content, {
        headers: {
          'Content-Type': type,
          'Content-Length': String(details.size),
          'Cache-Control': file.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
          'Content-Security-Policy': "default-src 'self'; img-src 'self' https:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
          'Referrer-Policy': 'no-referrer',
        },
      });
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
      throw error;
    }
  };
}
