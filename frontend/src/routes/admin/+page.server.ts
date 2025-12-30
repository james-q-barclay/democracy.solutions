// Admin dashboard - Load summary data
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const supabase = locals.supabase;

  // Get meeting counts by status
  const { data: meetings } = await supabase
    .from('meetings')
    .select('id, status');

  const meetingStats = {
    total: meetings?.length || 0,
    draft: meetings?.filter((m) => m.status === 'draft').length || 0,
    active: meetings?.filter((m) => m.status === 'active').length || 0,
    voting: meetings?.filter((m) => m.status === 'voting').length || 0,
    closed: meetings?.filter((m) => m.status === 'closed').length || 0,
  };

  // Get member count
  const { count: memberCount } = await supabase
    .from('members')
    .select('id', { count: 'exact', head: true });

  // Get pending votes count
  const { count: pendingVotes } = await supabase
    .from('pending_votes')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending');

  // Get recent meetings
  const { data: recentMeetings } = await supabase
    .from('meetings')
    .select('id, title, status, scheduled_date')
    .order('created_at', { ascending: false })
    .limit(5);

  return {
    meetingStats,
    memberCount: memberCount || 0,
    pendingVotes: pendingVotes || 0,
    recentMeetings: recentMeetings || [],
  };
};
