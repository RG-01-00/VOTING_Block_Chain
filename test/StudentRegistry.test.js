const assert = require("assert");
const StudentRegistry = artifacts.require("StudentRegistry");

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

contract("StudentRegistry", (accounts) => {
  const [admin, student1, student2, student3, outsider] = accounts;
  let registry;

  beforeEach(async () => {
    registry = await StudentRegistry.new({ from: admin });
  });

  describe("Administrator Permissions", () => {
    it("sets the contract deployer as administrator", async () => {
      const contractAdmin = await registry.admin();
      assert.strictEqual(contractAdmin, admin);
    });

    it("prevents non-admins from approving, rejecting, or revoking students", async () => {
      await registry.requestRegistration("Alice Johnson", "STU-001", {
        from: student1,
      });

      await expectRevert(
        registry.approveStudent(student1, { from: student1 }),
        "Only administrator can perform this action"
      );
      await expectRevert(
        registry.approveStudent(student1, { from: outsider }),
        "Only administrator can perform this action"
      );
      await expectRevert(
        registry.rejectStudent(student1, { from: outsider }),
        "Only administrator can perform this action"
      );

      await registry.approveStudent(student1, { from: admin });

      await expectRevert(
        registry.revokeStudent(student1, { from: outsider }),
        "Only administrator can perform this action"
      );

      await registry.revokeStudent(student1, { from: admin });

      await expectRevert(
        registry.restoreStudent(student1, { from: student1 }),
        "Only administrator can perform this action"
      );
      await expectRevert(
        registry.restoreStudent(student1, { from: outsider }),
        "Only administrator can perform this action"
      );
    });
  });

  describe("Registration Requests", () => {
    it("allows a student to request registration and emits RegistrationRequested", async () => {
      const tx = await registry.requestRegistration("Alice Johnson", "STU-001", {
        from: student1,
      });

      assert.strictEqual(await registry.isPending(student1), true);
      assert.strictEqual(await registry.isRegistered(student1), false);
      assert.strictEqual(
        Number(await registry.getStudentStatus(student1)),
        1 // Pending
      );

      const student = await registry.getStudent(student1);
      assert.strictEqual(student.wallet, student1);
      assert.strictEqual(student.name, "Alice Johnson");
      assert.strictEqual(student.studentId, "STU-001");

      const event = tx.logs.find((log) => log.event === "RegistrationRequested");
      assert(event, "RegistrationRequested event should be emitted");
      assert.strictEqual(event.args.student, student1);
      assert.strictEqual(event.args.name, "Alice Johnson");
      assert.strictEqual(event.args.studentId, "STU-001");
    });

    it("rejects empty name or student ID", async () => {
      await expectRevert(
        registry.requestRegistration("", "STU-001", { from: student1 }),
        "Student name cannot be empty"
      );
      await expectRevert(
        registry.requestRegistration("Alice Johnson", "", { from: student1 }),
        "Student ID cannot be empty"
      );
    });

    it("prevents duplicate registration requests from the same wallet", async () => {
      await registry.requestRegistration("Alice Johnson", "STU-001", {
        from: student1,
      });

      await expectRevert(
        registry.requestRegistration("Alice Johnson", "STU-001", {
          from: student1,
        }),
        "Registration request is already pending"
      );

      await registry.approveStudent(student1, { from: admin });

      await expectRevert(
        registry.requestRegistration("Alice Johnson", "STU-999", {
          from: student1,
        }),
        "Student is already approved"
      );
    });

    it("prevents different wallets from claiming the same student ID", async () => {
      await registry.requestRegistration("Alice Johnson", "STU-001", {
        from: student1,
      });

      await expectRevert(
        registry.requestRegistration("Bob Smith", "STU-001", {
          from: student2,
        }),
        "Student ID is already registered"
      );
    });
  });

  describe("Approval, Rejection, and Revocation", () => {
    it("allows admin to approve a pending student and emits StudentApproved", async () => {
      await registry.requestRegistration("Alice Johnson", "STU-001", {
        from: student1,
      });

      const tx = await registry.approveStudent(student1, { from: admin });
      assert.strictEqual(await registry.isRegistered(student1), true);
      assert.strictEqual(await registry.isPending(student1), false);
      assert.strictEqual(Number(await registry.approvedCount()), 1);

      const event = tx.logs.find((log) => log.event === "StudentApproved");
      assert(event, "StudentApproved event should be emitted");
      assert.strictEqual(event.args.student, student1);
    });

    it("allows admin to reject a pending student and keeps them unregistered", async () => {
      await registry.requestRegistration("Bob Smith", "STU-002", {
        from: student2,
      });

      const tx = await registry.rejectStudent(student2, { from: admin });
      assert.strictEqual(await registry.isRegistered(student2), false);
      assert.strictEqual(
        Number(await registry.getStudentStatus(student2)),
        3 // Rejected
      );
      assert.strictEqual(Number(await registry.approvedCount()), 0);

      const event = tx.logs.find((log) => log.event === "StudentRejected");
      assert(event, "StudentRejected event should be emitted");
      assert.strictEqual(event.args.student, student2);
    });

    it("allows a rejected student to resubmit and releases the rejected student ID", async () => {
      await registry.requestRegistration("Bob Smith", "STU-002", {
        from: student2,
      });
      await registry.rejectStudent(student2, { from: admin });

      // Another student can now claim the released student ID if Bob made a mistake
      await registry.requestRegistration("Real Owner", "STU-002", {
        from: student3,
      });
      await registry.approveStudent(student3, { from: admin });
      assert.strictEqual(await registry.isRegistered(student3), true);

      // Rejected student can resubmit with a corrected student ID without duplicating applicant list
      await registry.requestRegistration("Bob Smith", "STU-002-FIXED", {
        from: student2,
      });
      assert.strictEqual(await registry.isPending(student2), true);
      assert.strictEqual(Number(await registry.getApplicantCount()), 2);

      await registry.approveStudent(student2, { from: admin });
      assert.strictEqual(await registry.isRegistered(student2), true);
      assert.strictEqual(Number(await registry.approvedCount()), 2);
    });

    it("allows a rejected student to resubmit using their original student ID", async () => {
      await registry.requestRegistration("Bob Typo", "STU-002", {
        from: student2,
      });
      await registry.rejectStudent(student2, { from: admin });

      await registry.requestRegistration("Bob Smith", "STU-002", {
        from: student2,
      });
      await registry.approveStudent(student2, { from: admin });

      const record = await registry.getStudent(student2);
      assert.strictEqual(record.name, "Bob Smith");
      assert.strictEqual(record.studentId, "STU-002");
      assert.strictEqual(await registry.isRegistered(student2), true);
      assert.strictEqual(Number(await registry.approvedCount()), 1);
    });

    it("allows admin to revoke and explicitly restore a student while keeping approvedCount accurate", async () => {
      await registry.requestRegistration("Charlie Brown", "STU-003", {
        from: student3,
      });
      await registry.approveStudent(student3, { from: admin });
      assert.strictEqual(await registry.isRegistered(student3), true);
      assert.strictEqual(Number(await registry.approvedCount()), 1);

      const revokeTx = await registry.revokeStudent(student3, { from: admin });
      assert.strictEqual(await registry.isRegistered(student3), false);
      assert.strictEqual(
        Number(await registry.getStudentStatus(student3)),
        4 // Revoked
      );
      assert.strictEqual(Number(await registry.approvedCount()), 0);

      const revokeEvent = revokeTx.logs.find(
        (log) => log.event === "StudentRevoked"
      );
      assert(revokeEvent, "StudentRevoked event should be emitted");
      assert.strictEqual(revokeEvent.args.student, student3);

      // Revoked student cannot self-re-register
      await expectRevert(
        registry.requestRegistration("Charlie Brown", "STU-003", {
          from: student3,
        }),
        "Student authorization is revoked"
      );

      // Admin explicitly restores the revoked student
      const restoreTx = await registry.restoreStudent(student3, { from: admin });
      assert.strictEqual(await registry.isRegistered(student3), true);
      assert.strictEqual(
        Number(await registry.getStudentStatus(student3)),
        2 // Approved
      );
      assert.strictEqual(Number(await registry.approvedCount()), 1);

      const restoreEvent = restoreTx.logs.find(
        (log) => log.event === "StudentRestored"
      );
      assert(restoreEvent, "StudentRestored event should be emitted");
      assert.strictEqual(restoreEvent.args.student, student3);
    });

    it("prevents invalid state transitions for approve, reject, revoke, and restore", async () => {
      await expectRevert(
        registry.approveStudent(student1, { from: admin }),
        "Student does not have a pending request"
      );
      await expectRevert(
        registry.rejectStudent(student1, { from: admin }),
        "Student does not have a pending request"
      );
      await expectRevert(
        registry.revokeStudent(student1, { from: admin }),
        "Student is not currently approved"
      );
      await expectRevert(
        registry.restoreStudent(student1, { from: admin }),
        "Student is not currently revoked"
      );
    });

    it("tracks all applicants via public view functions without duplicates", async () => {
      await registry.requestRegistration("Alice", "STU-001", { from: student1 });
      await registry.requestRegistration("Bob", "STU-002", { from: student2 });
      await registry.rejectStudent(student2, { from: admin });
      await registry.requestRegistration("Bob Fixed", "STU-002", {
        from: student2,
      });

      assert.strictEqual(Number(await registry.getApplicantCount()), 2);
      const applicants = await registry.getAllApplicants();
      assert.deepStrictEqual(applicants, [student1, student2]);

      const allStudents = await registry.getAllStudents();
      assert.strictEqual(allStudents.length, 2);
      assert.strictEqual(allStudents[0].name, "Alice");
      assert.strictEqual(allStudents[1].name, "Bob Fixed");
    });
  });
});
