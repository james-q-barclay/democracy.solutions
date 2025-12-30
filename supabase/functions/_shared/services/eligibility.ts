// Eligibility service for Edge Functions
// Determines vote weight based on membership or shares

import { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

export interface EligibilityResult {
  eligible: boolean;
  weight: number;
  error?: {
    message: string;
    code: string;
    status: number;
  };
}

/**
 * Check eligibility and determine vote weight
 * - For associations: weight = 1 if active member
 * - For companies: weight = share count
 */
export async function checkEligibility(
  supabase: SupabaseClient,
  memberId: string,
  organizationId: string
): Promise<EligibilityResult> {
  // Check for share-based weight (company board voting)
  const { data: shares } = await supabase
    .from("shares")
    .select("share_count")
    .eq("member_id", memberId)
    .eq("organization_id", organizationId)
    .single();

  if (shares) {
    return {
      eligible: true,
      weight: shares.share_count,
    };
  }

  // Check membership for standard voting
  const { data: membership } = await supabase
    .from("memberships")
    .select("status")
    .eq("member_id", memberId)
    .eq("organization_id", organizationId)
    .eq("status", "active")
    .single();

  if (!membership) {
    return {
      eligible: false,
      weight: 0,
      error: {
        message: "You are not an active member of this organization",
        code: "NOT_ELIGIBLE",
        status: 403,
      },
    };
  }

  // Default weight for association members
  return {
    eligible: true,
    weight: 1,
  };
}
