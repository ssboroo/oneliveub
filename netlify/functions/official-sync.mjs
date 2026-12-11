import { syncOfficial } from '../lib/official.mjs';

export default async () => {
  const sources = await syncOfficial();
  return Response.json({ sources });
};
