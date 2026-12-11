import { readOfficial } from '../lib/official.mjs';

export default async (request) => {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
  const snapshot = await readOfficial();
  return Response.json({ news: snapshot.oneNews ?? [], record: snapshot.oneAthlete ?? null, sources: snapshot.sources ?? {} },
    { headers: { 'Cache-Control': 'public, max-age=60' } });
};
