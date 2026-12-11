const assert = require("assert");
const StudentRegistry = artifacts.require("StudentRegistry");
const Voting = artifacts.require("Voting");

async function expectRevert(promise, expectedMessage) {
  try {
    await promise;
    assert.fail(
      `Expected transaction to revert with "${expectedMessage}", but it succeeded`
    );
  } catch (error) {
    if (error.name === "AssertionError") throw error;
    const msg = `${error.reason || ""} ${error.message || ""}`;
    assert(
      msg.includes(expectedMessage),
      `Expected revert containing "${expectedMessage}", got: "${msg}"`
    );
  }
}

async function getLatestTimestamp() {
  const block = await web3.eth.getBlock("latest");
  return Number(block.timestamp);
}

async function advanceTimeAndMine(seconds) {
  await new Promise((resolve, reject) => {
    web3.currentProvider.send(
      {
        jsonrpc: "2.0",
        method: "evm_increaseTime",
        params: [seconds],
        id: Date.now(),
      },
      (err) => (err ? reject(err) : resolve())
    );
  });
  await new Promise((resolve, reject) => {
    web3.currentProvider.send(
      {
        jsonrpc: "2.0",
        method: "evm_mine",
        params: [],
        id: Date.now() + 1,
      },
      (err) => (err ? reject(err) : resolve())
    );
  });
}

contract("Voting", (accounts) => {
  const [admin, student1, student2, pendingStudent, rejectedStudent, outsider] =
    accounts;

  let registry;
  let voting;

  beforeEach(async () => {
    registry = await StudentRegistry.new({ from: admin });
    voting = await Voting.new(registry.address, { from: admin });

    await registry.requestRegistration("Alice", "STU-101", { from: student1 });
    await registry.approveStudent(student1, { from: admin });

    await registry.requestRegistration("Bob", "STU-102", { from: student2 });
    await registry.approveStudent(student2, { from: admin });

    await registry.requestRegistration("Charlie", "STU-103", {
      from: pendingStudent,
    });

    await registry.requestRegistration("Dana", "STU-104", {
      from: rejectedStudent,
    });
    await registry.rejectStudent(rejectedStudent, { from: admin });
  });

  describe("Administrator Permissions and Election Lifecycle", () => {
    it("allows only admin to create elections, add candidates, start, and end elections", async () => {
      const now = await getLatestTimestamp();

      await expectRevert(
        voting.createElection("Guild Election", "Annual guild vote", now, now + 3600, {
          from: student1,
        }),
        "Only administrator can perform this action"
      );

      const createTx = await voting.createElection(
        "Student Council 2026",
        "Elect the student council president",
        now,
        now + 3600,
        { from: admin }
      );
      const createdEvent = createTx.logs.find(
        (l) => l.event === "ElectionCreated"
      );
      assert(createdEvent, "ElectionCreated event should be emitted");
      assert.strictEqual(Number(createdEvent.args.electionId), 1);

      await expectRevert(
        voting.addCandidate(1, "Candidate A", "Platform A", { from: outsider }),
        "Only administrator can perform this action"
      );

      await expectRevert(
        voting.startElection(1, { from: admin }),
        "Election must have at least one candidate before starting"
      );

      const candTx = await voting.addCandidate(
        1,
        "Candidate A",
        "Campus sustainability",
        { from: admin }
      );
      const candEvent = candTx.logs.find((l) => l.event === "CandidateAdded");
      assert(candEvent, "CandidateAdded event should be emitted");
      assert.strictEqual(Number(candEvent.args.candidateId), 1);

      await expectRevert(
        voting.startElection(1, { from: student1 }),
        "Only administrator can perform this action"
      );

      const startTx = await voting.startElection(1, { from: admin });
      assert(
        startTx.logs.find((l) => l.event === "ElectionStarted"),
        "ElectionStarted event should be emitted"
      );

      await expectRevert(
        voting.addCandidate(1, "Late Candidate", "Should fail", { from: admin }),
        "Candidates can only be added before the election starts"
      );

      await expectRevert(
        voting.endElection(1, { from: student1 }),
        "Only administrator can perform this action"
      );

      const endTx = await voting.endElection(1, { from: admin });
      assert(
        endTx.logs.find((l) => l.event === "ElectionEnded"),
        "ElectionEnded event should be emitted"
      );

      await expectRevert(
        voting.startElection(1, { from: admin }),
        "Completed elections cannot be restarted"
      );
    });

    it("rejects invalid election timestamps", async () => {
      const now = await getLatestTimestamp();
      await expectRevert(
        voting.createElection("Invalid", "Bad range", now + 500, now + 100, {
          from: admin,
        }),
        "End time must be after start time"
      );
      await expectRevert(
        voting.createElection("Expired", "Past end time", now - 500, now - 10, {
          from: admin,
        }),
        "End time must be in the future"
      );
    });
  });

  describe("Authorization and Voting Rules", () => {
    let electionId;

    beforeEach(async () => {
      const now = await getLatestTimestamp();
      await voting.createElection(
        "CS Representative",
        "Computer Science department vote",
        now,
        now + 3600,
        { from: admin }
      );
      electionId = 1;
      await voting.addCandidate(electionId, "Elena Vance", "Open lab hours", {
        from: admin,
      });
      await voting.addCandidate(electionId, "Marcus Cole", "Hackathon fund", {
        from: admin,
      });
      await voting.startElection(electionId, { from: admin });
    });

    it("blocks unregistered, pending, rejected, and revoked students from voting", async () => {
      await expectRevert(
        voting.vote(electionId, 1, { from: outsider }),
        "Only approved students can vote"
      );
      await expectRevert(
        voting.vote(electionId, 1, { from: pendingStudent }),
        "Only approved students can vote"
      );
      await expectRevert(
        voting.vote(electionId, 1, { from: rejectedStudent }),
        "Only approved students can vote"
      );

      await registry.revokeStudent(student2, { from: admin });
      await expectRevert(
        voting.vote(electionId, 1, { from: student2 }),
        "Only approved students can vote"
      );

      // Restoring the student restores their voting eligibility
      await registry.restoreStudent(student2, { from: admin });
      await voting.vote(electionId, 2, { from: student2 });
      assert.strictEqual(await voting.hasVoted(electionId, student2), true);
    });

    it("allows approved students to vote and exposes public results", async () => {
      const tx = await voting.vote(electionId, 1, { from: student1 });
      const voteEvent = tx.logs.find((l) => l.event === "VoteCast");
      assert(voteEvent, "VoteCast event should be emitted");
      assert.strictEqual(Number(voteEvent.args.electionId), 1);
      assert.strictEqual(Number(voteEvent.args.candidateId), 1);
      assert.strictEqual(voteEvent.args.voter, student1);

      await voting.vote(electionId, 2, { from: student2 });

      assert.strictEqual(await voting.hasVoted(electionId, student1), true);
      assert.strictEqual(
        Number(await voting.getStudentVote(electionId, student1)),
        1
      );

      const results = await voting.getElectionResults(electionId, {
        from: outsider,
      });
      assert.strictEqual(Number(results.totalVotes), 2);
      assert.strictEqual(Number(results.status), 1); // Active
      assert.strictEqual(Number(results.candidateResults[0].voteCount), 1);
      assert.strictEqual(Number(results.candidateResults[1].voteCount), 1);
    });

    it("prevents duplicate voting in the same election", async () => {
      await voting.vote(electionId, 1, { from: student1 });

      await expectRevert(
        voting.vote(electionId, 2, { from: student1 }),
        "Student has already voted in this election"
      );
    });

    it("rejects invalid candidate IDs and nonexistent elections", async () => {
      await expectRevert(
        voting.vote(electionId, 0, { from: student1 }),
        "Invalid candidate ID"
      );
      await expectRevert(
        voting.vote(electionId, 99, { from: student1 }),
        "Invalid candidate ID"
      );
      await expectRevert(
        voting.vote(999, 1, { from: student1 }),
        "Election does not exist"
      );
    });
  });

  describe("Election Time Windows", () => {
    it("prevents voting before startTime, after endTime, or when not Active", async () => {
      const now = await getLatestTimestamp();
      await voting.createElection(
        "Future Election",
        "Starts in 10 minutes",
        now + 600,
        now + 3600,
        { from: admin }
      );
      await voting.addCandidate(1, "Candidate 1", "Desc 1", { from: admin });

      // Not started yet (Created status)
      let state = await voting.getElectionState(1);
      assert.strictEqual(Number(state.storedStatus), 0); // Created
      assert.strictEqual(Number(state.effectiveStatus), 0); // Created
      assert.strictEqual(state.votingOpen, false);
      assert.strictEqual(state.activePastEndTime, false);

      await expectRevert(
        voting.vote(1, 1, { from: student1 }),
        "Election is not active"
      );

      // Started by admin, but block.timestamp < startTime (Scheduled)
      await voting.startElection(1, { from: admin });
      state = await voting.getElectionState(1);
      assert.strictEqual(Number(state.storedStatus), 1); // Active
      assert.strictEqual(Number(state.effectiveStatus), 1); // Scheduled
      assert.strictEqual(state.votingOpen, false);
      assert.strictEqual(state.activePastEndTime, false);

      await expectRevert(
        voting.vote(1, 1, { from: student1 }),
        "Voting period has not started yet"
      );

      // Advance into active window (Open)
      await advanceTimeAndMine(700);
      state = await voting.getElectionState(1);
      assert.strictEqual(Number(state.storedStatus), 1); // Active
      assert.strictEqual(Number(state.effectiveStatus), 2); // Open
      assert.strictEqual(state.votingOpen, true);
      assert.strictEqual(state.activePastEndTime, false);

      await voting.vote(1, 1, { from: student1 });

      // Advance past endTime while storedStatus is still Active (Expired)
      await advanceTimeAndMine(3600);
      state = await voting.getElectionState(1);
      assert.strictEqual(Number(state.storedStatus), 1); // Still Active in storage
      assert.strictEqual(Number(state.effectiveStatus), 3); // Expired
      assert.strictEqual(state.votingOpen, false);
      assert.strictEqual(state.activePastEndTime, true);
      assert.strictEqual(await voting.isActivePastEndTime(1), true);
      assert.strictEqual(Number(await voting.getEffectiveStatus(1)), 3);

      await expectRevert(
        voting.vote(1, 1, { from: student2 }),
        "Voting period has ended"
      );

      // Admin can still formally finalize the expired Active election to Ended
      await voting.endElection(1, { from: admin });
      state = await voting.getElectionState(1);
      assert.strictEqual(Number(state.storedStatus), 2); // Ended
      assert.strictEqual(Number(state.effectiveStatus), 4); // Ended
      assert.strictEqual(state.votingOpen, false);
      assert.strictEqual(state.activePastEndTime, false);
    });

    it("prevents voting after admin ends an active election", async () => {
      const now = await getLatestTimestamp();
      await voting.createElection("Quick Vote", "Desc", now, now + 3600, {
        from: admin,
      });
      await voting.addCandidate(1, "Candidate 1", "Desc 1", { from: admin });
      await voting.startElection(1, { from: admin });
      await voting.endElection(1, { from: admin });

      await expectRevert(
        voting.vote(1, 1, { from: student1 }),
        "Election is not active"
      );
    });
  });

  describe("Multiple Independent Elections", () => {
    it("maintains separate candidates, vote counts, and voter state per election", async () => {
      const now = await getLatestTimestamp();

      await voting.createElection("Election 1", "President", now, now + 3600, {
        from: admin,
      });
      await voting.addCandidate(1, "Alice P", "Presidential", { from: admin });
      await voting.addCandidate(1, "Bob P", "Presidential", { from: admin });
      await voting.startElection(1, { from: admin });

      await voting.createElection("Election 2", "Treasurer", now, now + 3600, {
        from: admin,
      });
      await voting.addCandidate(2, "Carol T", "Budget", { from: admin });
      await voting.addCandidate(2, "Dave T", "Transparency", { from: admin });
      await voting.startElection(2, { from: admin });

      // student1 votes in both elections independently
      await voting.vote(1, 1, { from: student1 });
      await voting.vote(2, 2, { from: student1 });

      // student2 votes only in election 2
      await voting.vote(2, 2, { from: student2 });

      assert.strictEqual(await voting.hasVoted(1, student1), true);
      assert.strictEqual(await voting.hasVoted(1, student2), false);
      assert.strictEqual(await voting.hasVoted(2, student1), true);
      assert.strictEqual(await voting.hasVoted(2, student2), true);

      const results1 = await voting.getElectionResults(1);
      const results2 = await voting.getElectionResults(2);

      assert.strictEqual(Number(results1.totalVotes), 1);
      assert.strictEqual(Number(results1.candidateResults[0].voteCount), 1);
      assert.strictEqual(Number(results1.candidateResults[1].voteCount), 0);

      assert.strictEqual(Number(results2.totalVotes), 2);
      assert.strictEqual(Number(results2.candidateResults[0].voteCount), 0);
      assert.strictEqual(Number(results2.candidateResults[1].voteCount), 2);
    });
  });

  describe("Candidate Applications and Approvals", () => {
    let electionId;

    beforeEach(async () => {
      const now = await getLatestTimestamp();
      await voting.createElection(
        "Senate Election",
        "Student senate seats",
        now,
        now + 3600,
        { from: admin }
      );
      electionId = 1;
    });

    it("blocks unregistered, pending, and rejected students from applying as candidates", async () => {
      await expectRevert(
        voting.applyAsCandidate(electionId, "Outsider", "Platform", {
          from: outsider,
        }),
        "Only approved students can apply as candidates"
      );
      await expectRevert(
        voting.applyAsCandidate(electionId, "Charlie", "Platform", {
          from: pendingStudent,
        }),
        "Only approved students can apply as candidates"
      );
      await expectRevert(
        voting.applyAsCandidate(electionId, "Dana", "Platform", {
          from: rejectedStudent,
        }),
        "Only approved students can apply as candidates"
      );
    });

    it("keeps pending and rejected applications out of official candidates until admin approves", async () => {
      const submitTx = await voting.applyAsCandidate(
        electionId,
        "Alice Candidate",
        "Open campus transit",
        { from: student1 }
      );
      assert(
        submitTx.logs.find((l) => l.event === "CandidateApplicationSubmitted"),
        "CandidateApplicationSubmitted event should be emitted"
      );

      // Pending application must NOT appear in official election candidates
      let officialCandidates = await voting.getElectionCandidates(electionId);
      assert.strictEqual(officialCandidates.length, 0);

      let apps = await voting.getElectionCandidateApplications(electionId);
      assert.strictEqual(apps.length, 1);
      assert.strictEqual(Number(apps[0].status), 1); // Pending

      // Non-admin student cannot approve or reject candidate applications
      await expectRevert(
        voting.approveCandidateApplication(electionId, student1, {
          from: student2,
        }),
        "Only administrator can perform this action"
      );
      await expectRevert(
        voting.rejectCandidateApplication(electionId, student1, {
          from: student2,
        }),
        "Only administrator can perform this action"
      );

      // Admin rejects first application, applicant resubmits, admin approves
      const rejTx = await voting.rejectCandidateApplication(
        electionId,
        student1,
        { from: admin }
      );
      assert(
        rejTx.logs.find((l) => l.event === "CandidateApplicationRejected"),
        "CandidateApplicationRejected event should be emitted"
      );
      officialCandidates = await voting.getElectionCandidates(electionId);
      assert.strictEqual(officialCandidates.length, 0);

      await voting.applyAsCandidate(
        electionId,
        "Alice Revised",
        "Updated library and transit manifesto",
        { from: student1 }
      );

      const appTx = await voting.approveCandidateApplication(
        electionId,
        student1,
        { from: admin }
      );
      assert(
        appTx.logs.find((l) => l.event === "CandidateApplicationApproved"),
        "CandidateApplicationApproved event should be emitted"
      );
      assert(
        appTx.logs.find((l) => l.event === "CandidateAdded"),
        "CandidateAdded event should be emitted on approval"
      );

      officialCandidates = await voting.getElectionCandidates(electionId);
      assert.strictEqual(officialCandidates.length, 1);
      assert.strictEqual(officialCandidates[0].name, "Alice Revised");

      // Approved candidate cannot submit duplicate application
      await expectRevert(
        voting.applyAsCandidate(electionId, "Duplicate", "Platform", {
          from: student1,
        }),
        "Candidate application is already approved"
      );
    });

    it("supports both approved applications and direct admin additions, blocks post-start applications, and lets non-candidate approved students vote", async () => {
      await voting.applyAsCandidate(
        electionId,
        "Alice App",
        "Applied candidate",
        { from: student1 }
      );
      await voting.approveCandidateApplication(electionId, student1, {
        from: admin,
      });

      await voting.addCandidate(
        electionId,
        "Direct Admin Pick",
        "Added directly by admin",
        { from: admin }
      );

      await voting.startElection(electionId, { from: admin });

      // Cannot apply once election is Active
      await expectRevert(
        voting.applyAsCandidate(electionId, "Bob Late", "Too late", {
          from: student2,
        }),
        "Candidate applications are only accepted before the election starts"
      );

      // student2 is an approved student who is NOT a candidate, and can still vote once
      await voting.vote(electionId, 1, { from: student2 });
      assert.strictEqual(await voting.hasVoted(electionId, student2), true);
      await expectRevert(
        voting.vote(electionId, 2, { from: student2 }),
        "Student has already voted in this election"
      );
    });
  });
});
