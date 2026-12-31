// Sparzi Mobile — Permanent Account Deletion Edge Function (Supabase)
// Required by Apple App Store Guideline 5.1.1(v) & Google Play User Data Policy.
// Deploy with: supabase functions deploy delete-account
//
// Security model:
// - Caller sends their own user access token in Authorization: Bearer <jwt>.
// - Function verifies the JWT with the public anon key (never trusts a body user_id).
// - Removes user-owned Storage objects (<uid>/*) from avatars, covers, and media buckets.
// - Deletes the auth user using the server-side SUPABASE_SERVICE_ROLE_KEY, which cascades
//   across public.profiles, posts, friendships, conversations, direct_messages,
//   circle_messages, user_settings, safety_reports, and feedback_items.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const USER_BUCKETS = ['avatars', 'covers', 'media'] as const;
const MAX_LIST_PAGE = 100;

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

async function purgeUserBucketFolder(
  adminClient: ReturnType<typeof createClient>,
  bucket: string,
  userId: string
): Promise<number> {
  let removed = 0;
  for (let page = 0; page < 10; page++) {
    const { data: items, error } = await adminClient.storage
      .from(bucket)
      .list(userId, { limit: MAX_LIST_PAGE, offset: 0 });
    if (error || !items || items.length === 0) break;

    const paths = items
      .filter((item) => item && typeof item.name === 'string' && item.name.length > 0)
      .map((item) => `${userId}/${item.name}`);

    if (paths.length === 0) break;
    const { error: rmErr } = await adminClient.storage.from(bucket).remove(paths);
    if (rmErr) break;
    removed += paths.length;
    if (items.length < MAX_LIST_PAGE) break;
  }
  return removed;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Server environment is not configured' }, 500);
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Missing Authorization bearer token' }, 401);
  }

  // Optional explicit confirmation guard
  try {
    const contentType = req.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const payload = (await req.json().catch(() => null)) as { confirm?: string } | null;
      if (payload && payload.confirm !== undefined && payload.confirm !== 'DELETE') {
        return jsonResponse({ error: 'Confirmation phrase must equal DELETE' }, 400);
      }
    }
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  // Verify caller identity strictly via Supabase Auth
  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await callerClient.auth.getUser();
  if (userErr || !userData?.user?.id) {
    return jsonResponse({ error: 'Invalid or expired session token' }, 401);
  }

  const userId = userData.user.id;
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let storageFilesRemoved = 0;
  for (const bucket of USER_BUCKETS) {
    storageFilesRemoved += await purgeUserBucketFolder(adminClient, bucket, userId);
  }

  const { error: deleteErr } = await adminClient.auth.admin.deleteUser(userId);
  if (deleteErr) {
    return jsonResponse({ error: 'Failed to permanently delete account' }, 500);
  }

  return jsonResponse({
    deleted: true,
    storageFilesRemoved,
  });
});
