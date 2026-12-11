# VoteChain — Concise UI, Student ID Identity, Direct Election Launch & Onboarding Guide

Streamlines VoteChain's text density and workflows by eliminating repetitive explanations, replacing raw wallet addresses with Student IDs, renaming pre-published elections to **Open for Candidates**, redirecting to the homepage on account switches, adding direct Upcoming and Publish launch modes with inline candidates to election creation, and guiding newly registered students with a replayable walkthrough modal.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> All three workflow decisions below were confirmed during clarification and require no changes to deployed smart contracts or environment contract addresses.

- **Confirmed Decision 1 — Direct Election Launch with Inline Candidates**: The administrator election creation form will support adding initial candidate rows directly inside the form and choosing between **Save for Later (`Open for Candidates`)**, **Schedule as Upcoming**, and **Publish Immediately (Allow Voting)**, executing the required on-chain creation, candidate addition, and start sequence automatically.
- **Confirmed Decision 2 — `Open for Candidates` Labeling & Student ID Identity**: All `"Draft"` labels become **`Open for Candidates`** with a concise readiness notice (*"Voting is allowed once candidate entries are fulfilled and the administrator publishes this election."*). Displayed `0x...` wallet addresses are replaced with registered **Student IDs** across navigation, vote receipts, activity feeds, verification lookup, candidate applications, and admin tables (with `"Administrator"` shown for admin accounts).
- **Confirmed Decision 3 — Post-Registration Guided Tour**: A concise step-by-step student guide popup launches automatically once right after a student submits registration, and remains replayable anytime from a dedicated button in the hamburger navigation menu.
- **Account Switch Navigation & Copy Cleanup**: Switching accounts in MetaMask or via the in-app **Switch Wallet** control redirects to `/` automatically, and redundant instructional paragraphs and helper text are trimmed across forms, cards, and banners.

---

## 1. Overview & Core Concept

- **What It Does**: Aligns VoteChain's interface with how university elections actually operate—identifying voters and applicants by their **Student ID** instead of hexadecimal wallet strings, letting administrators publish or schedule elections right at creation time without mandatory intermediate "draft" detours, and stripping away cluttered explanatory prose so every screen communicates status and action in a single glance.
- **Target Audience / Persona**:
  - *University Students*: Register once with their Student ID, receive an immediate step-by-step walkthrough popup, apply as candidates during **Open for Candidates**, and vote in **Active** elections without seeing confusing wallet jargon.
  - *Election Administrators*: Create elections as saved pre-launch polls, scheduled upcoming elections, or immediately active ballots from a single form, and review students and applications by Student ID.
- **Key Value**: Eliminates multi-step admin friction, prevents users from getting stranded on unauthorized pages after switching MetaMask accounts, and presents clean, human-readable Student IDs across receipts and verification lookups.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Account Switch Redirect Flow**:
   - Whenever the active MetaMask account transitions from one address to another (via wallet extension account change or **Switch Wallet**), the router clears transient transaction state and navigates immediately to `/` so the new account sees its matching homepage role banner and elections.
2. **Concise Copy & `Open for Candidates` Lifecycle**:
   - Pre-published elections appear under **Open for Candidates** (on the homepage, directory, election detail view, and admin console) with a single concise line: *"Voting is allowed once candidate entries are fulfilled and the administrator publishes this election."*
   - Multi-sentence instructions, repetitive eligibility explanations, and contract-rule lectures are condensed into crisp single-line labels and direct action triggers.
3. **Student ID Identity Everywhere**:
   - Top navigation bar, navigation drawer, homepage identity strip, ballot confirmation modal, "You have already voted" receipt, activity history, candidate application tables, and admin student/application rosters display the user's **Student ID** (e.g., `STU-2026-0412`) or `Administrator`, instead of `0x1234...5678`.
   - The **Public Voter Verification** tool in Results lets anyone look up ballot participation by entering a **Student ID** directly (resolved against the public on-chain student directory, while still accepting a raw address if manually pasted).
4. **3-Mode Create Election Form (Admin)**:
   - Inside Administration → Elections, administrators fill in Title, Description, Start Time, and End Time, plus an inline **Initial Candidates** builder (`+ Add Candidate` row with Name and Platform Summary).
   - Three clear actions at the bottom of the form:
     - **Save (`Open for Candidates`)**: Saves the election pre-launch (candidates optional) so students can apply.
     - **Schedule Upcoming**: Requires at least 1 candidate and a future Start Time; creates, adds candidates, and publishes to **Upcoming**.
     - **Publish Immediately**: Requires at least 1 candidate and an active Start Time (defaulting to current time); creates, adds candidates, and opens voting immediately.
   - Existing **Open for Candidates** elections also retain clear **Publish / Allow Voting** and **Schedule Upcoming** quick actions without disabling buttons.
5. **Post-Registration Guided Walkthrough + Menu Replay**:
   - Immediately after a student submits registration, a clean multi-step dialog appears summarizing the 3 next steps (*Wait for Approval* → *Apply as Candidate (Optional)* → *Vote & Verify by Student ID*), tracked locally so it auto-opens only once per registration.
   - A **Student Guide** button inside the hamburger menu allows anyone to replay the walkthrough anytime.

### Visual Identity & Theme

- **Aesthetic Direction**: Preserves VoteChain's existing dark (`#030612` / `#0B1120`) and light (`#F8FAFC` / `#FFFFFF`) institutional aesthetic—crisp single-elevation borders, electric blue primary actions (`#2563EB`), emerald active/approved indicators, and zero generic dashboard clutter.
- **Color Palette & Tokens**: Uses the existing Tailwind dual-theme palette (`--background`, `--surface`, `--border`, `--primary`) with `dark:` variants across all new elements (including the inline candidate rows and the guided tour modal).
- **Typography & Hierarchy**: Clean sans-serif headings with `tabular-nums` monospace reserved strictly for numeric counters, election IDs, Student IDs, and timestamps—never raw wallet addresses in voter-facing prose.
- **Component Styling & Layout**: Unboxed metadata joined by `·` middots, single-line `whitespace-nowrap` action buttons, crisp `1px` borders, and accessible centered dialog modals (`role="dialog"`, `aria-modal="true"`, backdrop click and `Escape` dismissal).

### Interactive Feedback & Motion

- Multi-transaction creation (**Schedule Upcoming** / **Publish Immediately**) reports live step progress (*Step 1 of 3: Creating election…* → *Adding candidate…* → *Publishing…*) through the existing transaction status panel so MetaMask confirmations feel predictable.
- Guided tour modal uses smooth step indicator dots and `Back` / `Next` / `Got it` controls without interrupting cold first-load homepage browsing.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Client-Side Student ID Directory Resolution**:
  - *Chosen Approach*: Load the public student roster once in the shared blockchain data hook to build bidirectional `wallet ↔ Student ID` lookup maps for every page and event summary.
  - *Why*: `StudentRegistry` already exposes its full student list publicly on-chain without admin-only gating, so every screen and activity log can show Student IDs immediately without redeploying smart contracts or changing `.env` addresses.
  - *Alternatives Considered*: Modifying Solidity contracts to emit `studentId` inside every `Voting` event—rejected because it would break existing `.env` deployments and require contract redeployment.

- **Decision 2 — Sequential On-Chain Creation for Launch Modes**:
  - *Chosen Approach*: Keep `Voting.sol` unchanged and orchestrate `createElection` → `addCandidate` (for each inline candidate row) → `startElection` sequentially from the frontend transaction flow, parsing the `ElectionCreated` event from the receipt to target the newly created election ID.
  - *Why*: Lets administrators create and immediately launch or schedule elections in one unified form while remaining 100% compatible with the deployed `Voting` contract.
  - *Alternatives Considered*: Writing a new batch Solidity function—rejected to preserve deployed contract compatibility.

- **Decision 3 — Router-Level Redirect on Active Wallet Change**:
  - *Chosen Approach*: Watch wallet transitions inside the router shell and call `navigate("/", { replace: true })` only when moving from one connected account to a different account (not during silent page load hydration).
  - *Why*: Ensures switching between Admin and Student accounts in MetaMask always lands cleanly on the Homepage without breaking deep-link refreshes.

- **Decision 4 — Local Persistence for One-Time Onboarding Guide**:
  - *Chosen Approach*: Store a lightweight completion flag in `localStorage` keyed by registered wallet/app state so the walkthrough triggers automatically once right after registration, paired with a persistent replay button in the navigation drawer.
  - *Why*: Zero backend dependencies and instant display right when the registration transaction confirms.

---

## 4. Technical Architecture & Data Strategy

### System Architecture & Data Flow

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                        Blockchain Context & Router                       │
│  MetaMask accountsChanged / Switch Wallet ──▶ Redirect to Home ("/")     │
└───────────────────────────────┬──────────────────────────────────────────┘
                                │ active wallet & read provider
                                ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                     Shared On-Chain Data Hook                            │
│  ┌─────────────────────────────┐    ┌─────────────────────────────────┐  │
│  │ StudentRegistry Directory   │    │ Voting Contract State           │  │
│  │ • wallet ↔ Student ID map   │    │ • Elections + Effective States  │  │
│  │ • Current Student Record    │    │ • Candidates & Wallet Votes     │  │
│  └──────────────┬──────────────┘    └────────────────┬────────────────┘  │
└─────────────────┼────────────────────────────────────┼───────────────────┘
                  │                                    │
                  ▼                                    ▼
┌────────────────────────────────────┐  ┌──────────────────────────────────┐
│ Student Views & Concise Identity   │  │ Admin Console & Multi-Tx Engine  │
│ • Header / Menu: Student ID badge  │  │ • Create Form + Candidate Rows   │
│ • Open for Candidates sections     │  │   ├─ Save (Open for Candidates)  │
│ • Vote Receipts & Activity Feed    │  │   ├─ Schedule Upcoming (future)  │
│ • Results Lookup by Student ID     │  │   └─ Publish Immediately (open)  │
│ • Post-Registration Guide Modal    │  │ • Roster & Apps keyed by ID      │
└────────────────────────────────────┘  └──────────────────────────────────┘
```

### Data Model & State Mapping

- **Student Directory Index**: Derived map (`Record<string, StudentRecord>` keyed by lowercase address, plus reverse `studentId → wallet` index) passed down in the shared overview state. Helper formatter resolves any address to `Student ID` (or `Administrator` if it matches contract admin).
- **Election Lifecycle Labels**:
  - `EffectiveElectionState.Created` → **Open for Candidates** (replaces `"Draft"` everywhere).
  - `EffectiveElectionState.Scheduled` → **Upcoming**.
  - `EffectiveElectionState.Open` → **Active**.
  - `EffectiveElectionState.Expired` / `Ended` → **Completed** / **Ended**.
- **Create Election Submission State**:
  - Holds form fields (`title`, `description`, `startInput`, `endInput`, `candidates: Array<{ name, description }>`), validates date windows and candidate requirements based on the chosen launch button (`save` vs `upcoming` vs `publish`), and tracks step-by-step transaction progress cleanly.
- **Onboarding Guide State**:
  - Triggered right after `registerStudentTx` succeeds; persisted via a local seen flag with a manual trigger callback exposed to the navigation drawer.
