// Validation service for Edge Functions
// Validates vote requests against database records

import { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

export interface ValidationResult {
  valid: boolean;
  member?: {
    id: string;
    personnummer_hash: string;
    role: string;
  };
  election?: {
    id: string;
    chain_id: string;
    organization_id: string;
    options: Array<{ index: number; label: string }>;
    deadline: string;
    status: string;
  };
  error?: {
    message: string;
    code: string;
    status: number;
  };
}

/**
 * Validate a vote request
 * Checks: member exists, election exists and is active, option is valid, not already voted
 */
export async function validateVoteRequest(
  supabase: SupabaseClient,
  userId: string,
  electionId: string,
  optionIndex: number
): Promise<ValidationResult> {
  // 1. Check member exists and is linked to auth user
  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("id, personnummer_hash, role")
    .eq("auth_id", userId)
    .single();

  if (memberError || !member) {
    return {
      valid: false,
      error: {
        message: "User is not a registered member",
        code: "NOT_MEMBER",
        status: 403,
      },
    };
  }

  // 2. Check election exists
  const { data: election, error: electionError } = await supabase
    .from("elections")
    .select("id, chain_id, organization_id, options, deadline, status")
    .eq("id", electionId)
    .single();

  if (electionError || !election) {
    return {
      valid: false,
      error: {
        message: "Election not found",
        code: "ELECTION_NOT_FOUND",
        status: 404,
      },
    };
  }

  // 3. Check election is active
  if (election.status !== "active") {
    return {
      valid: false,
      error: {
        message: "Election is not active",
        code: "ELECTION_CLOSED",
        status: 400,
      },
    };
  }

  // 4. Check deadline hasn't passed
  const deadline = new Date(election.deadline);
  if (new Date() > deadline) {
    return {
      valid: false,
      error: {
        message: "Election deadline has passed",
        code: "DEADLINE_PASSED",
        status: 400,
      },
    };
  }

  // 5. Validate option index
  const options = election.options as Array<{ index: number; label: string }>;
  if (optionIndex < 0 || optionIndex >= options.length) {
    return {
      valid: false,
      error: {
        message: `Invalid option_index. Valid range: 0-${options.length - 1}`,
        code: "INVALID_OPTION_INDEX",
        status: 400,
      },
    };
  }

  // 6. Check for existing vote (double-vote prevention)
  // Check pending_votes table (current async system)
  const { data: pendingVote } = await supabase
    .from("pending_votes")
    .select("id, status")
    .eq("member_id", member.id)
    .eq("election_id", electionId)
    .single();

  if (pendingVote) {
    return {
      valid: false,
      error: {
        message: pendingVote.status === "confirmed"
          ? "You have already voted in this election"
          : "Your vote is pending blockchain confirmation",
        code: "ALREADY_VOTED",
        status: 400,
      },
    };
  }

  // Also check vote_receipts for backward compatibility
  const { data: existingReceipt } = await supabase
    .from("vote_receipts")
    .select("id")
    .eq("member_id", member.id)
    .eq("election_id", electionId)
    .single();

  if (existingReceipt) {
    return {
      valid: false,
      error: {
        message: "You have already voted in this election",
        code: "ALREADY_VOTED",
        status: 400,
      },
    };
  }

  return {
    valid: true,
    member,
    election,
  };
}
