export default function donation(request) {
  const headers = { 'Cache-Control': 'no-store' };
  if (request.method !== 'GET') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET' } });
  }
  const account = process.env.PUBLIC_DONATION_ACCOUNT?.trim() ?? '';
  return Response.json(
    { account: /^\d{8,20}$/.test(account) ? account : '' },
    { headers }
  );
}
