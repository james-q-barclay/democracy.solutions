import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
  // Session will be set by hooks.server.ts
  return {
    session: locals.session ?? null,
  };
};
