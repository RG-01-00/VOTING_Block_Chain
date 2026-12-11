// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

interface IStudentRegistry {
    function isRegistered(address _student) external view returns (bool);
}

/**
 * @title Voting
 * @notice Manages multiple independent student elections, candidates, and
 *         verifiable on-chain voting for approved students from StudentRegistry.
 * @dev Transparency notice: All election details, candidate tallies, voter participation,
 *      and individual ballot choices (via VoteCast events and getStudentVote) are publicly
 *      visible on-chain. This contract provides transparent, auditable voting and does NOT
 *      provide anonymous or secret-ballot voting.
 */
contract Voting {
    enum ElectionStatus {
        Created,
        Active,
        Ended
    }

    enum EffectiveElectionState {
        Created,
        Scheduled,
        Open,
        Expired,
        Ended
    }

    enum CandidateApplicationStatus {
        None,
        Pending,
        Approved,
        Rejected
    }

    struct Candidate {
        uint256 id;
        string name;
        string description;
        uint256 voteCount;
    }

    struct CandidateApplication {
        uint256 electionId;
        address applicant;
        string name;
        string description;
        CandidateApplicationStatus status;
        uint256 appliedAt;
        uint256 updatedAt;
    }

    struct Election {
        uint256 id;
        string title;
        string description;
        uint256 startTime;
        uint256 endTime;
        ElectionStatus status;
        uint256 candidateCount;
        uint256 totalVotes;
    }

    address public admin;
    IStudentRegistry public studentRegistry;
    uint256 public electionCount;

    mapping(uint256 => Election) private elections;
    mapping(uint256 => mapping(uint256 => Candidate)) private candidates;
    mapping(uint256 => mapping(address => bool)) private hasVotedInElection;
    mapping(uint256 => mapping(address => uint256)) private votedCandidateInElection;
    mapping(uint256 => mapping(address => CandidateApplication)) private candidateApplications;
    mapping(uint256 => address[]) private electionCandidateApplicants;

    event ElectionCreated(
        uint256 indexed electionId,
        string title,
        uint256 startTime,
        uint256 endTime
    );
    event CandidateAdded(
        uint256 indexed electionId,
        uint256 indexed candidateId,
        string name
    );
    event CandidateApplicationSubmitted(
        uint256 indexed electionId,
        address indexed applicant,
        string name,
        uint256 timestamp
    );
    event CandidateApplicationApproved(
        uint256 indexed electionId,
        address indexed applicant,
        uint256 indexed candidateId,
        string name,
        uint256 timestamp
    );
    event CandidateApplicationRejected(
        uint256 indexed electionId,
        address indexed applicant,
        uint256 timestamp
    );
    event ElectionStarted(uint256 indexed electionId, uint256 timestamp);
    event ElectionEnded(uint256 indexed electionId, uint256 timestamp);
    event VoteCast(
        uint256 indexed electionId,
        uint256 indexed candidateId,
        address indexed voter,
        uint256 timestamp
    );

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only administrator can perform this action");
        _;
    }

    modifier electionExists(uint256 _electionId) {
        require(
            _electionId > 0 && _electionId <= electionCount,
            "Election does not exist"
        );
        _;
    }

    /**
     * @param _studentRegistryAddress Deployed StudentRegistry contract address.
     */
    constructor(address _studentRegistryAddress) {
        require(
            _studentRegistryAddress != address(0),
            "Invalid StudentRegistry address"
        );
        admin = msg.sender;
        studentRegistry = IStudentRegistry(_studentRegistryAddress);
    }

    /**
     * @notice Creates a new election in Created status.
     */
    function createElection(
        string calldata _title,
        string calldata _description,
        uint256 _startTime,
        uint256 _endTime
    ) external onlyAdmin returns (uint256) {
        require(bytes(_title).length > 0, "Election title cannot be empty");
        require(
            bytes(_description).length > 0,
            "Election description cannot be empty"
        );
        require(_endTime > _startTime, "End time must be after start time");
        require(
            _endTime > block.timestamp,
            "End time must be in the future"
        );

        electionCount += 1;
        uint256 newElectionId = electionCount;

        elections[newElectionId] = Election({
            id: newElectionId,
            title: _title,
            description: _description,
            startTime: _startTime,
            endTime: _endTime,
            status: ElectionStatus.Created,
            candidateCount: 0,
            totalVotes: 0
        });

        emit ElectionCreated(newElectionId, _title, _startTime, _endTime);
        return newElectionId;
    }

    /**
     * @notice Allows an approved student to apply to become a candidate before an election starts.
     *         Rejected applicants may submit a revised application while the election is in Created status.
     *         Pending applications do not enter the official candidate list unless approved by the admin.
     */
    function applyAsCandidate(
        uint256 _electionId,
        string calldata _name,
        string calldata _description
    ) external electionExists(_electionId) {
        require(
            studentRegistry.isRegistered(msg.sender),
            "Only approved students can apply as candidates"
        );

        Election storage election = elections[_electionId];
        require(
            election.status == ElectionStatus.Created,
            "Candidate applications are only accepted before the election starts"
        );
        require(bytes(_name).length > 0, "Candidate name cannot be empty");
        require(
            bytes(_description).length > 0,
            "Candidate description cannot be empty"
        );

        CandidateApplicationStatus currentStatus = candidateApplications[_electionId][
            msg.sender
        ].status;
        require(
            currentStatus != CandidateApplicationStatus.Pending,
            "Candidate application is already pending"
        );
        require(
            currentStatus != CandidateApplicationStatus.Approved,
            "Candidate application is already approved"
        );

        bool isNewApplicant = (currentStatus == CandidateApplicationStatus.None);

        candidateApplications[_electionId][msg.sender] = CandidateApplication({
            electionId: _electionId,
            applicant: msg.sender,
            name: _name,
            description: _description,
            status: CandidateApplicationStatus.Pending,
            appliedAt: block.timestamp,
            updatedAt: block.timestamp
        });

        if (isNewApplicant) {
            electionCandidateApplicants[_electionId].push(msg.sender);
        }

        emit CandidateApplicationSubmitted(
            _electionId,
            msg.sender,
            _name,
            block.timestamp
        );
    }

    /**
     * @notice Approves a pending student candidate application and adds them to the official candidate list.
     */
    function approveCandidateApplication(
        uint256 _electionId,
        address _applicant
    ) external onlyAdmin electionExists(_electionId) returns (uint256) {
        require(_applicant != address(0), "Invalid applicant address");

        Election storage election = elections[_electionId];
        require(
            election.status == ElectionStatus.Created,
            "Candidates can only be approved before the election starts"
        );

        CandidateApplication storage app = candidateApplications[_electionId][
            _applicant
        ];
        require(
            app.status == CandidateApplicationStatus.Pending,
            "No pending candidate application found"
        );
        require(
            studentRegistry.isRegistered(_applicant),
            "Applicant is no longer an approved student"
        );

        app.status = CandidateApplicationStatus.Approved;
        app.updatedAt = block.timestamp;

        election.candidateCount += 1;
        uint256 newCandidateId = election.candidateCount;

        candidates[_electionId][newCandidateId] = Candidate({
            id: newCandidateId,
            name: app.name,
            description: app.description,
            voteCount: 0
        });

        emit CandidateAdded(_electionId, newCandidateId, app.name);
        emit CandidateApplicationApproved(
            _electionId,
            _applicant,
            newCandidateId,
            app.name,
            block.timestamp
        );
        return newCandidateId;
    }

    /**
     * @notice Rejects a pending student candidate application without adding them to the ballot.
     */
    function rejectCandidateApplication(
        uint256 _electionId,
        address _applicant
    ) external onlyAdmin electionExists(_electionId) {
        require(_applicant != address(0), "Invalid applicant address");

        Election storage election = elections[_electionId];
        require(
            election.status == ElectionStatus.Created,
            "Candidate applications can only be reviewed before the election starts"
        );

        CandidateApplication storage app = candidateApplications[_electionId][
            _applicant
        ];
        require(
            app.status == CandidateApplicationStatus.Pending,
            "No pending candidate application found"
        );

        app.status = CandidateApplicationStatus.Rejected;
        app.updatedAt = block.timestamp;

        emit CandidateApplicationRejected(_electionId, _applicant, block.timestamp);
    }

    /**
     * @notice Adds a candidate directly by the administrator before an election starts.
     */
    function addCandidate(
        uint256 _electionId,
        string calldata _name,
        string calldata _description
    ) external onlyAdmin electionExists(_electionId) returns (uint256) {
        Election storage election = elections[_electionId];
        require(
            election.status == ElectionStatus.Created,
            "Candidates can only be added before the election starts"
        );
        require(bytes(_name).length > 0, "Candidate name cannot be empty");
        require(
            bytes(_description).length > 0,
            "Candidate description cannot be empty"
        );

        election.candidateCount += 1;
        uint256 newCandidateId = election.candidateCount;

        candidates[_electionId][newCandidateId] = Candidate({
            id: newCandidateId,
            name: _name,
            description: _description,
            voteCount: 0
        });

        emit CandidateAdded(_electionId, newCandidateId, _name);
        return newCandidateId;
    }

    /**
     * @notice Starts an election that has at least one candidate and has not ended.
     */
    function startElection(
        uint256 _electionId
    ) external onlyAdmin electionExists(_electionId) {
        Election storage election = elections[_electionId];
        require(
            election.status != ElectionStatus.Ended,
            "Completed elections cannot be restarted"
        );
        require(
            election.status == ElectionStatus.Created,
            "Election is already active"
        );
        require(
            election.candidateCount > 0,
            "Election must have at least one candidate before starting"
        );
        require(
            block.timestamp < election.endTime,
            "Cannot start an election whose end time has passed"
        );

        election.status = ElectionStatus.Active;
        emit ElectionStarted(_electionId, block.timestamp);
    }

    /**
     * @notice Ends an active election. Completed elections cannot be restarted.
     */
    function endElection(
        uint256 _electionId
    ) external onlyAdmin electionExists(_electionId) {
        Election storage election = elections[_electionId];
        require(
            election.status == ElectionStatus.Active,
            "Only active elections can be ended"
        );

        election.status = ElectionStatus.Ended;
        emit ElectionEnded(_electionId, block.timestamp);
    }

    /**
     * @notice Casts a single vote for a candidate in an active election during its voting period.
     * @dev Each approved student may vote at most once per election. Because VoteCast events
     *      and per-voter mappings record the voter address and candidate ID on-chain,
     *      individual votes are publicly visible and not anonymous.
     */
    function vote(
        uint256 _electionId,
        uint256 _candidateId
    ) external electionExists(_electionId) {
        require(
            studentRegistry.isRegistered(msg.sender),
            "Only approved students can vote"
        );

        Election storage election = elections[_electionId];
        require(
            election.status == ElectionStatus.Active,
            "Election is not active"
        );
        require(
            block.timestamp >= election.startTime,
            "Voting period has not started yet"
        );
        require(
            block.timestamp <= election.endTime,
            "Voting period has ended"
        );
        require(
            !hasVotedInElection[_electionId][msg.sender],
            "Student has already voted in this election"
        );
        require(
            _candidateId > 0 && _candidateId <= election.candidateCount,
            "Invalid candidate ID"
        );

        hasVotedInElection[_electionId][msg.sender] = true;
        votedCandidateInElection[_electionId][msg.sender] = _candidateId;
        candidates[_electionId][_candidateId].voteCount += 1;
        election.totalVotes += 1;

        emit VoteCast(_electionId, _candidateId, msg.sender, block.timestamp);
    }

    /**
     * @notice Returns total number of elections created.
     */
    function getElectionCount() external view returns (uint256) {
        return electionCount;
    }

    /**
     * @notice Returns metadata and totals for a specific election.
     */
    function getElection(
        uint256 _electionId
    ) external view electionExists(_electionId) returns (Election memory) {
        return elections[_electionId];
    }

    /**
     * @notice Returns all created elections.
     */
    function getAllElections() external view returns (Election[] memory) {
        Election[] memory list = new Election[](electionCount);
        for (uint256 i = 1; i <= electionCount; i++) {
            list[i - 1] = elections[i];
        }
        return list;
    }

    /**
     * @notice Returns a specific candidate within an election.
     */
    function getCandidate(
        uint256 _electionId,
        uint256 _candidateId
    ) external view electionExists(_electionId) returns (Candidate memory) {
        require(
            _candidateId > 0 && _candidateId <= elections[_electionId].candidateCount,
            "Invalid candidate ID"
        );
        return candidates[_electionId][_candidateId];
    }

    /**
     * @notice Returns all candidates and their vote counts for an election.
     */
    function getElectionCandidates(
        uint256 _electionId
    ) external view electionExists(_electionId) returns (Candidate[] memory) {
        uint256 count = elections[_electionId].candidateCount;
        Candidate[] memory list = new Candidate[](count);
        for (uint256 i = 1; i <= count; i++) {
            list[i - 1] = candidates[_electionId][i];
        }
        return list;
    }

    /**
     * @notice Returns a student's candidate application record for a specific election.
     */
    function getCandidateApplication(
        uint256 _electionId,
        address _applicant
    )
        external
        view
        electionExists(_electionId)
        returns (CandidateApplication memory)
    {
        return candidateApplications[_electionId][_applicant];
    }

    /**
     * @notice Returns all candidate applications submitted for a specific election.
     */
    function getElectionCandidateApplications(
        uint256 _electionId
    )
        external
        view
        electionExists(_electionId)
        returns (CandidateApplication[] memory)
    {
        address[] storage applicants = electionCandidateApplicants[_electionId];
        uint256 count = applicants.length;
        CandidateApplication[] memory list = new CandidateApplication[](count);
        for (uint256 i = 0; i < count; i++) {
            list[i] = candidateApplications[_electionId][applicants[i]];
        }
        return list;
    }

    /**
     * @notice Publicly readable results for an election.
     */
    function getElectionResults(
        uint256 _electionId
    )
        external
        view
        electionExists(_electionId)
        returns (
            Candidate[] memory candidateResults,
            uint256 totalVotes,
            ElectionStatus status
        )
    {
        Election storage election = elections[_electionId];
        uint256 count = election.candidateCount;
        Candidate[] memory list = new Candidate[](count);
        for (uint256 i = 1; i <= count; i++) {
            list[i - 1] = candidates[_electionId][i];
        }
        return (list, election.totalVotes, election.status);
    }

    /**
     * @notice Returns whether a student has voted in a specific election.
     */
    function hasVoted(
        uint256 _electionId,
        address _student
    ) external view electionExists(_electionId) returns (bool) {
        return hasVotedInElection[_electionId][_student];
    }

    /**
     * @notice Returns the candidate ID a student voted for in a given election (0 if not voted).
     * @dev Individual vote selections are publicly readable on-chain.
     */
    function getStudentVote(
        uint256 _electionId,
        address _student
    ) external view electionExists(_electionId) returns (uint256) {
        return votedCandidateInElection[_electionId][_student];
    }

    /**
     * @notice Returns true if the election is currently active and within its voting window.
     */
    function isVotingOpen(
        uint256 _electionId
    ) public view electionExists(_electionId) returns (bool) {
        Election storage election = elections[_electionId];
        return
            election.status == ElectionStatus.Active &&
            block.timestamp >= election.startTime &&
            block.timestamp <= election.endTime;
    }

    /**
     * @notice Returns true when an election is still marked Active in storage
     *         but its scheduled endTime has already passed.
     */
    function isActivePastEndTime(
        uint256 _electionId
    ) public view electionExists(_electionId) returns (bool) {
        Election storage election = elections[_electionId];
        return
            election.status == ElectionStatus.Active &&
            block.timestamp > election.endTime;
    }

    /**
     * @notice Computes the effective lifecycle state of an election by combining its
     *         stored ElectionStatus with block.timestamp. Distinguishes an Active election
     *         that is Scheduled, Open, or Expired (past endTime without endElection called).
     */
    function getEffectiveStatus(
        uint256 _electionId
    ) public view electionExists(_electionId) returns (EffectiveElectionState) {
        Election storage election = elections[_electionId];
        if (election.status == ElectionStatus.Created) {
            return EffectiveElectionState.Created;
        }
        if (election.status == ElectionStatus.Ended) {
            return EffectiveElectionState.Ended;
        }
        if (block.timestamp < election.startTime) {
            return EffectiveElectionState.Scheduled;
        }
        if (block.timestamp > election.endTime) {
            return EffectiveElectionState.Expired;
        }
        return EffectiveElectionState.Open;
    }

    /**
     * @notice Returns both the stored ElectionStatus and time-aware state flags for an election.
     */
    function getElectionState(
        uint256 _electionId
    )
        external
        view
        electionExists(_electionId)
        returns (
            ElectionStatus storedStatus,
            EffectiveElectionState effectiveStatus,
            bool votingOpen,
            bool activePastEndTime
        )
    {
        return (
            elections[_electionId].status,
            getEffectiveStatus(_electionId),
            isVotingOpen(_electionId),
            isActivePastEndTime(_electionId)
        );
    }
}
