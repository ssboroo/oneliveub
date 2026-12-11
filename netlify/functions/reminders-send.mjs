import events from './events.mjs';
import { dispatchDue } from '../lib/push.mjs';

export default async () => {
  const response = await events(new Request('https://oneliveub.netlify.app/.netlify/functions/events'));
  if (!response.ok) throw new Error('Calendar unavailable');
  const { events: calendar } = await response.json();
  return Response.json({ sent: await dispatchDue(calendar) });
};
