// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title StudentRegistry
 * @notice Manages decentralized student registration, verification, and authorization
 *         for the VoteChain student election platform.
 * @dev Transparency notice: All student registration data (wallet address, full name,
 *      student ID, registration status, and timestamps) stored in this contract or emitted
 *      in events is publicly visible on the blockchain.
 */
contract StudentRegistry {
    enum RegistrationStatus {
        None,
        Pending,
        Approved,
        Rejected,
        Revoked
    }

    struct Student {
        address wallet;
        string name;
        string studentId;
        RegistrationStatus status;
        uint256 requestedAt;
        uint256 updatedAt;
    }

    address public admin;
    uint256 public approvedCount;

    mapping(address => Student) private students;
    mapping(bytes32 => bool) private usedStudentIds;
    address[] private applicantAddresses;

    event RegistrationRequested(
        address indexed student,
        string name,
        string studentId,
        uint256 timestamp
    );
    event StudentApproved(address indexed student, uint256 timestamp);
    event StudentRejected(address indexed student, uint256 timestamp);
    event StudentRevoked(address indexed student, uint256 timestamp);
    event StudentRestored(address indexed student, uint256 timestamp);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only administrator can perform this action");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    /**
     * @notice Allows a student to submit a registration request with their connected wallet.
     *         Rejected students may submit a new registration request; revoked students
     *         cannot re-register themselves and must be explicitly restored by the administrator.
     * @dev Submitted student name and student ID are stored and emitted publicly on-chain.
     * @param _name Full name of the student.
     * @param _studentId Unique academic student identifier.
     */
    function requestRegistration(
        string calldata _name,
        string calldata _studentId
    ) external {
        require(bytes(_name).length > 0, "Student name cannot be empty");
        require(bytes(_studentId).length > 0, "Student ID cannot be empty");

        RegistrationStatus currentStatus = students[msg.sender].status;
        require(
            currentStatus != RegistrationStatus.Pending,
            "Registration request is already pending"
        );
        require(
            currentStatus != RegistrationStatus.Approved,
            "Student is already approved"
        );
        require(
            currentStatus != RegistrationStatus.Revoked,
            "Student authorization is revoked"
        );

        bytes32 studentIdHash = keccak256(abi.encodePacked(_studentId));
        require(!usedStudentIds[studentIdHash], "Student ID is already registered");

        bool isNewApplicant = (currentStatus == RegistrationStatus.None);
        usedStudentIds[studentIdHash] = true;

        students[msg.sender] = Student({
            wallet: msg.sender,
            name: _name,
            studentId: _studentId,
            status: RegistrationStatus.Pending,
            requestedAt: block.timestamp,
            updatedAt: block.timestamp
        });

        if (isNewApplicant) {
            applicantAddresses.push(msg.sender);
        }

        emit RegistrationRequested(msg.sender, _name, _studentId, block.timestamp);
    }

    /**
     * @notice Approves a pending student registration request.
     * @param _student Wallet address of the student to approve.
     */
    function approveStudent(address _student) external onlyAdmin {
        require(_student != address(0), "Invalid student address");
        require(
            students[_student].status == RegistrationStatus.Pending,
            "Student does not have a pending request"
        );

        students[_student].status = RegistrationStatus.Approved;
        students[_student].updatedAt = block.timestamp;
        approvedCount += 1;

        emit StudentApproved(_student, block.timestamp);
    }

    /**
     * @notice Rejects a pending student registration request and releases the claimed student ID
     *         so the applicant may resubmit with corrected details or the rightful owner may use it.
     * @param _student Wallet address of the student to reject.
     */
    function rejectStudent(address _student) external onlyAdmin {
        require(_student != address(0), "Invalid student address");
        require(
            students[_student].status == RegistrationStatus.Pending,
            "Student does not have a pending request"
        );

        bytes32 studentIdHash = keccak256(
            abi.encodePacked(students[_student].studentId)
        );
        usedStudentIds[studentIdHash] = false;

        students[_student].status = RegistrationStatus.Rejected;
        students[_student].updatedAt = block.timestamp;

        emit StudentRejected(_student, block.timestamp);
    }

    /**
     * @notice Revokes authorization of a previously approved student.
     *         Revoked students remain unauthorized unless explicitly restored by the administrator.
     * @param _student Wallet address of the student to revoke.
     */
    function revokeStudent(address _student) external onlyAdmin {
        require(_student != address(0), "Invalid student address");
        require(
            students[_student].status == RegistrationStatus.Approved,
            "Student is not currently approved"
        );

        students[_student].status = RegistrationStatus.Revoked;
        students[_student].updatedAt = block.timestamp;
        approvedCount -= 1;

        emit StudentRevoked(_student, block.timestamp);
    }

    /**
     * @notice Explicitly restores authorization for a previously revoked student.
     * @param _student Wallet address of the revoked student to restore.
     */
    function restoreStudent(address _student) external onlyAdmin {
        require(_student != address(0), "Invalid student address");
        require(
            students[_student].status == RegistrationStatus.Revoked,
            "Student is not currently revoked"
        );

        students[_student].status = RegistrationStatus.Approved;
        students[_student].updatedAt = block.timestamp;
        approvedCount += 1;

        emit StudentRestored(_student, block.timestamp);
    }

    /**
     * @notice Returns true only if the address belongs to an approved student.
     */
    function isRegistered(address _student) external view returns (bool) {
        return students[_student].status == RegistrationStatus.Approved;
    }

    /**
     * @notice Returns true if the address has a pending registration request.
     */
    function isPending(address _student) external view returns (bool) {
        return students[_student].status == RegistrationStatus.Pending;
    }

    /**
     * @notice Returns the current registration status of a wallet address.
     */
    function getStudentStatus(
        address _student
    ) external view returns (RegistrationStatus) {
        return students[_student].status;
    }

    /**
     * @notice Returns the full student record for a given wallet address.
     */
    function getStudent(
        address _student
    ) external view returns (Student memory) {
        return students[_student];
    }

    /**
     * @notice Returns the total number of addresses that have requested registration.
     */
    function getApplicantCount() external view returns (uint256) {
        return applicantAddresses.length;
    }

    /**
     * @notice Returns all wallet addresses that have submitted registration requests.
     */
    function getAllApplicants() external view returns (address[] memory) {
        return applicantAddresses;
    }

    /**
     * @notice Returns all student registration records for administrative review.
     */
    function getAllStudents() external view returns (Student[] memory) {
        uint256 count = applicantAddresses.length;
        Student[] memory list = new Student[](count);
        for (uint256 i = 0; i < count; i++) {
            list[i] = students[applicantAddresses[i]];
        }
        return list;
    }
}
