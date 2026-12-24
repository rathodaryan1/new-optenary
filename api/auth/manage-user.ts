import type { ApiRequest, ApiResponse } from '../_lib/supabaseAdmin.js';
import { getSupabaseAdmin, parseJsonBody, resolveRequestActor } from '../_lib/supabaseAdmin.js';

interface ManageUserBody {
  email: string;
  password: string;
  fullName: string;
  role: 'admin' | 'team' | 'client';
  clientId?: string;
  teamMemberId?: string;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    res.status(200).json({
      supabaseAuthSynced: false,
      note: 'SUPABASE_SERVICE_ROLE_KEY not configured on server; credential RPC handles verification.',
    });
    return;
  }

  try {
    const actor = await resolveRequestActor(req);
    if (actor.userId && actor.role !== 'admin') {
      res.status(403).json({ error: 'Only Admin can create or reset account passwords.' });
      return;
    }

    const body = await parseJsonBody<ManageUserBody>(req);
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const fullName = (body.fullName || '').trim();
    const role = body.role;

    if (!email || !email.includes('@') || password.length < 6) {
      res.status(400).json({
        error: 'Valid email and password (minimum 6 characters) are required.',
      });
      return;
    }

    // 1. Provision or update Supabase Auth user via Admin API
    const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const existingUser = listData?.users?.find(
      (u) => (u.email || '').toLowerCase() === email
    );

    let authUserId = existingUser?.id || '';
    if (existingUser) {
      const { error: updErr } = await admin.auth.admin.updateUserById(existingUser.id, {
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role,
        },
      });
      if (updErr) {
        res.status(400).json({ error: updErr.message });
        return;
      }
    } else {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role,
        },
      });
      if (createErr || !created.user) {
        res.status(400).json({ error: createErr?.message || 'Unable to create auth user.' });
        return;
      }
      authUserId = created.user.id;
    }

    // 2. Sync user_profiles & account_credentials via RPC
    if (authUserId) {
      await admin.from('user_profiles').upsert(
        {
          id: authUserId,
          email,
          full_name: fullName || email.split('@')[0],
          role,
          client_id: body.clientId || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      );
    }

    await admin.rpc('admin_set_account_credentials', {
      p_email: email,
      p_password: password,
      p_full_name: fullName || email.split('@')[0],
      p_role: role,
      p_client_id: body.clientId || null,
      p_team_member_id: body.teamMemberId || null,
      p_created_by: actor.email || 'Admin',
    });

    res.status(200).json({
      supabaseAuthSynced: true,
      email,
      role,
      userId: authUserId,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Server error managing user credentials.',
    });
  }
}
