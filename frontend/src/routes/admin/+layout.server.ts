// Admin layout - Auth guard for admin routes
import type { LayoutServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: LayoutServerLoad = async ({ locals }) => {
  const session = locals.session;

  // Require authentication
  if (!session) {
    throw redirect(303, '/login?redirect=/admin');
  }

  // Require admin role
  if (session.user.role !== 'admin') {
    throw redirect(303, '/?error=admin_required');
  }

  return {
    user: session.user,
  };
};
