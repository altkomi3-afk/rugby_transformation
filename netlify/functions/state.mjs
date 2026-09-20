// netlify/functions/state.mjs
//
// GET  /api/state  -> { currentSportId, sportsData } for the logged-in user
//   sportsData is keyed by sport id (rugby/soccer/baseball/basketball/volleyball),
//   each holding { overrides, customFormations, freeformSnapshot, recordings, arrows, currentFormationKey }.
// PUT  /api/state  -> body is that same shape; overwrites the logged-in user's saved data
//
// The shape of sportsData is treated as an opaque per-sport blob here — this
// function does not need to know the details of any one sport, only that the
// two top-level fields exist.
//
// Uses @netlify/identity's getUser(), which reads the session from the
// request's cookies automatically (the browser sends them because the
// front-end calls the same @netlify/identity login()/signup() functions).
// No manual Authorization header handling is needed on either side.
//
// Requires Netlify Identity to be enabled for this project
// (Netlify UI -> Identity -> Enable Identity).

import { getUser } from '@netlify/identity';
import { getStore } from '@netlify/blobs';

const EMPTY_STATE = { currentSportId: 'rugby', sportsData: {} };

export default async (req, context) => {
  const user = await getUser();
  if (!user) {
    return new Response(JSON.stringify({ error: 'ログインが必要です。' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const store = getStore('rugby-board-user-data');
  const key = user.id;

  try {
    if (req.method === 'GET') {
      const data = await store.get(key, { type: 'json' });
      return Response.json(data || EMPTY_STATE);
    }

    if (req.method === 'PUT') {
      let body;
      try {
        body = await req.json();
      } catch (e) {
        return new Response(JSON.stringify({ error: '不正なデータです。' }), { status: 400 });
      }
      const toStore = {
        currentSportId: typeof body.currentSportId === 'string' ? body.currentSportId : 'rugby',
        sportsData: body.sportsData && typeof body.sportsData === 'object' ? body.sportsData : {},
      };
      await store.setJSON(key, toStore);
      return Response.json({ ok: true });
    }

    return new Response('Method Not Allowed', { status: 405 });
  } catch (err) {
    return new Response(JSON.stringify({ error: String((err && err.message) || err) }), { status: 500 });
  }
};

export const config = {
  path: '/api/state',
};
