# Democracy Solutions - Project Plan

**Student:** James  
**Program:** Blockchainutvecklare, Medieinstitutet  
**Submitted:** December 3, 2025

---

## 1) Project Idea Summary

Democracy Solutions is a blockchain-based voting platform for Swedish associations and company boards. The platform uses BankID for authentication and Cardano blockchain for storing votes securely.

The idea came from recognizing that most Swedish associations still use paper ballots or basic online forms that lack transparency. By putting votes on a blockchain, members can verify that their vote was counted correctly without revealing how they voted.

The platform hides all cryptocurrency complexity from users - they just log in with BankID, vote, and see results. A Swedish foundation operates the system, handling all blockchain transactions in the background. The Foundation covers all transaction fees (ADA), ensuring the user experience remains free and seamless.

**Value for the industry:** This project shows how blockchain can serve everyday civic purposes, not just financial applications. It demonstrates practical integration between Swedish digital identity (BankID) and smart contracts.

---

## 2) Target Audience

The primary target audience consists of Swedish associations (föreningar) and company boards requiring secure, transparent voting mechanisms. These organizations share a critical need to demonstrate verifiable voting integrity to their members while simultaneously maintaining strict individual privacy. By leveraging blockchain technology, this solution addresses their specific pain point of lacking verifiable trust in current digital voting tools.

- **Associations:** Need to prove results are honest to members.
- **Company Boards:** Need weighted voting for shareholders.

---

## 3) Goal of Your Product/Project

The primary goal of this project is to deliver a fully functional voting prototype within six weeks that bridges the gap between verified digital identity (BankID) and immutable blockchain records. The product is designed to be used by association managers to transparently administer elections and by members to cast verifiable votes without needing cryptocurrency knowledge. This solution will benefit the target audience by restoring trust in digital governance through cryptographic proof while maintaining a familiar and simple user experience.

**Expected outcome in 6 weeks:**
A working demo that shows the complete voting flow - from BankID login to blockchain-recorded vote to verifiable results.

**How it will be used:**
1. Association managers create proposals/elections
2. Members log in with BankID and cast votes
3. Votes are recorded on Cardano blockchain
4. Anyone can verify the final tally matches blockchain records

**Benefits for target audience:**
- Trust: Members can verify votes weren't manipulated
- Privacy: Individual votes stay anonymous
- Simplicity: No crypto knowledge needed - just use BankID like any Swedish service

---

## 4) Tech Stack

I selected this specific tech stack to maximize development velocity during the brief three-week coding window while ensuring a robust, verifiable security model. Supabase was chosen to eliminate complex backend DevOps by providing immediate authentication and database infrastructure, allowing focus to remain on the critical blockchain integration. The combination of SvelteKit and Aiken ensures a type-safe, performant environment for both the frontend user experience and the high-assurance smart contract logic.

**Programming Languages:**
- TypeScript (frontend + Edge Functions)
- Aiken (smart contracts)
- SQL (database)

**Frameworks:**
- SvelteKit 2 - Frontend framework
- Tailwind CSS - Styling
- Deno - Edge Functions runtime (built into Supabase)

**Libraries:**
- Lucid Evolution - Cardano transaction building (by Anastasia Labs)
- Aiken Standard Library - Smart contract utilities
- @criipto/auth-js - BankID authentication
- @supabase/supabase-js - Database and auth client

**Database:**
- PostgreSQL (via Supabase) - Members, memberships, shares, election metadata

**Blockchain:**
- Cardano Preview Testnet - Test environment
- Aiken - Smart contract language (compiles to Plutus Core)

**External Services:**
- Supabase - Backend-as-a-service (auth, DB, edge functions)
- Criipto - Swedish BankID identity provider
- Blockfrost - Cardano API (optional, backup to local node)

**Custodial Wallet Model:**
The Supabase Edge Function holds the Foundation's wallet private keys (encrypted via environment secrets). When a user votes, the Edge Function signs and submits the Cardano transaction on their behalf. Users never handle crypto keys - they just authenticate with BankID and click "vote."

**Voting Rights Management (handled in Supabase DB):**
- Association model: 1 member = 1 vote (paid membership status)
- Company model: 1 share = 1 vote (weighted by shareholding)

**Development Tools:**
- Docker - Local Cardano testnet
- Aiken CLI - Smart contract compilation
- Cloudflare Tunnel - HTTPS for BankID callbacks

**Documentation:**
- README with setup instructions
- Inline code comments
- This project report

---

## 5) Technical Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────────────────┐
│   Voter     │────▶│   Criipto   │────▶│       Supabase          │
│  (Mobile)   │     │  (BankID)   │     │  ┌─────────────────┐    │
└─────────────┘     └─────────────┘     │  │  Auth + DB      │    │
                                        │  │  (membership,   │    │
                                        │  │   voting rights)│    │
                                        │  └────────┬────────┘    │
                                        │           │             │
                                        │  ┌────────▼────────┐    │
                                        │  │ Edge Functions  │    │
                                        │  │ (tx building)   │    │
                                        │  └────────┬────────┘    │
                                        └───────────┼─────────────┘
                                                    │
                                                    ▼
                                             ┌─────────────┐
                                             │   Cardano   │
                                             │  Blockchain │
                                             └─────────────┘
```

**User flow:**

1. Voter opens the web app on their phone
2. Clicks "Login with BankID" - Supabase Auth redirects to Criipto
3. Authenticates with BankID (same as banking)
4. Returns to app - Supabase checks voting rights in database
5. If eligible (paid member or shareholder), sees available elections
6. Selects an option and clicks "Vote"
7. Edge Function builds transaction and submits to Cardano
8. Voter sees confirmation with blockchain transaction ID
9. Results page shows live tally from blockchain

**Vote Verification:**
After voting, the user receives a transaction hash (e.g., `abc123...`). They can click this link to view their vote on Cardanoscan (Cardano block explorer). This proves their vote was recorded on the blockchain - not just in the Foundation's database. Anyone can independently verify that total votes on-chain match the displayed results.

**Voting rights models:**

| Model | Use Case | How It Works |
|-------|----------|--------------|
| 1 member = 1 vote | Associations | Paid membership in DB grants voting right |
| 1 share = 1 vote | Company boards | Share count in DB determines vote weight |

**Manager flow:**

1. Manager logs in with BankID (admin role in Supabase)
2. Creates new election with title, options, and deadline
3. Edge Function deploys smart contract to Cardano
4. Shares election link with members
5. Views real-time vote counts (not individual votes)
6. Closes election when deadline passes

---

## 6) Legal Considerations

The project strictly adheres to GDPR regulations by hashing all personal data before any interaction with the blockchain, ensuring no identifiable information is permanently stored on-chain. Additionally, the custodial wallet model places the operational responsibility on the foundation, navigating MiCA regulations by avoiding user-held cryptocurrency custody. Operating under a Swedish foundation (stiftelse) structure provides the necessary legal accountability and compliance framework for this civic technology.

- **GDPR:** Personal data (personnummer from BankID) is hashed before blockchain storage. The foundation stores the mapping between hash and identity, deleted after election closes.
- **Swedish Foundation Law:** Operating through a stiftelse provides legal structure and accountability.
- **MiCA Regulation:** The platform doesn't involve cryptocurrency trading or custody for users - the foundation handles all ADA transactions internally. This should avoid CASP licensing requirements, but would need legal review for production.

---

## 7) References

**Technical:**
- Cardano Developer Portal: https://developers.cardano.org
- Aiken Language: https://aiken-lang.org
- Supabase Documentation: https://supabase.com/docs
- Supabase Edge Functions: https://supabase.com/docs/guides/functions
- Criipto Documentation: https://docs.criipto.com
- Lucid Evolution (transaction library): https://github.com/Anastasia-Labs/lucid-evolution

**Inspiration:**
- Vocdoni (blockchain voting): https://vocdoni.io
- Agora (secure voting research): https://agoravoting.com

**Regulatory:**
- MiCA Regulation overview
- GDPR requirements for identity handling

---

## Activity and Time Plan

**Coding Period:** December 5-30, 2025 (3 weeks)  
**Documentation:** December 30 - January 8, 2026  
**Presentation:** January 8-9, 2026

| Week/Sprint | Objective |
|-------------|-----------|
| Week 1 (Dec 5-11) - Sprint 1 | **Foundation:** Set up Supabase project, write Aiken smart contract, deploy to local testnet, create DB schema for memberships. Goal: Can submit vote to blockchain via Edge Function. |
| Week 2 (Dec 12-18) - Sprint 2 | **Integration:** Connect Criipto/BankID via Supabase Auth, build Edge Functions, create Svelte frontend. Goal: Complete user flow from BankID to blockchain vote with eligibility check. |
| Week 3 (Dec 19-30) - Sprint 3 | **Polish:** Bug fixes, Docker packaging for Cardano, documentation. Goal: Bug-free demo showing both association voting and weighted share voting. |

**Sprint 1 Tasks (Total: 8 SP):**
- Dev environment setup (Docker, Cardano node, Supabase project) - 1 SP
- Aiken smart contract (vote validator, double-vote prevention) with unit tests - 4 SP
- Supabase schema (members, memberships, shares tables) - 2 SP
- Local testnet deployment - 1 SP

**Sprint 2 Tasks (Total: 8 SP):**
- Criipto + Supabase Auth integration - 2 SP
- Edge Functions (vote submission, eligibility check) - 2 SP
- Svelte frontend (login, vote, results) - 4 SP

**Sprint 3 Tasks (Total: 8 SP):**
- Docker Compose for local Cardano - 2 SP
- Cloudflare Tunnel for demo - 1 SP
- Bug fixes and polish - 3 SP
- Code documentation - 2 SP

**Sprint Board Screenshot (GitHub Projects):**

[INSERT SCREENSHOT HERE]

---

## Function Analysis & Technical Breakdown

**Smart Contract Functions (Aiken):**

| Function | Purpose |
|----------|---------|
| `create_proposal` | Initialize election with options and deadline |
| `cast_vote` | Record vote, check voter hasn't voted before |
| `close_election` | Finalize results after deadline |

**Weighted Voting Implementation:**
Vote weight is passed as signed metadata from the Edge Function (oracle model). The backend looks up the voter's share count in the Supabase DB and includes it in the transaction. The smart contract trusts this weight since only the Foundation wallet can submit transactions. This is simpler than on-chain token verification and achievable in 3 weeks.

**Supabase Edge Functions:**

| Function | Purpose |
|----------|---------|
| `check-eligibility` | Verify user's voting rights from membership/share table |
| `submit-vote` | Build and submit Cardano transaction for vote |
| `create-election` | Deploy smart contract for new election (managers only) |
| `get-results` | Query blockchain for election results |

**Supabase Database Tables:**

| Table | Purpose |
|-------|---------|
| `members` | User profiles linked to BankID identity |
| `memberships` | Association membership status (active/expired) |
| `shares` | Share ownership for weighted voting |
| `elections` | Election metadata (cached from blockchain) |
| `vote_receipts` | Transaction IDs for user verification |

**Security Model:**

The foundation controls the wallet that submits transactions (custodial model). Users don't need to handle cryptocurrency. The smart contract enforces rules - even the foundation can't:
- Submit duplicate votes for same person
- Change votes after submission
- Modify results

Supabase Row Level Security (RLS) ensures:
- Users only see their own vote receipts
- Only admins can create elections
- Membership data is protected

---

*Project Plan submitted December 3, 2025*
