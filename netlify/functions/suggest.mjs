// Same public form used by the About page. Only acknowledge a confirmed submission.
const endpoint = 'https://docs.google.com/forms/d/e/1FAIpQLSdw2QMj4MCapbabKhXJaQg3MAy7oT6YzrUN1wmKYJO-x-TEcg/formResponse';
export default async function suggest(request) {
  const fail = status => Response.json({sent:false},{status});
  if (request.method !== 'POST') return fail(405);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return fail(415);
  const data = await request.json().catch(()=>null);
  const song = typeof data?.song === 'string' && data.song.trim();
  const artist = typeof data?.artist === 'string' ? data.artist.trim() : '';
  if (!song || song.length > 180 || artist.length > 180) return fail(400);
  try {
    const result = await fetch(endpoint,{
      method:'POST',
      body:new URLSearchParams({'entry.1038606063':song,'entry.1307417723':artist}),
      signal:AbortSignal.timeout(10000)
    });
    if (!result.ok || !/freebirdFormviewerViewResponseConfirmationMessage|Your response has been recorded|class="vHW8K"/i.test(await result.text())) return fail(502);
    return Response.json({sent:true});
  } catch { return fail(502); }
}
