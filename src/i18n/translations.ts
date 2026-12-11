import type { LanguageCode } from "../types/votechain";

export interface HelpGuideArticle {
  id: string;
  category: "onboarding" | "wallet" | "voting" | "results" | "troubleshooting";
  title: string;
  summary: string;
  steps: string[];
  tips: string[];
}

export interface TranslationDictionary {
  common: {
    home: string;
    elections: string;
    vote: string;
    results: string;
    register: string;
    apply: string;
    activity: string;
    admin: string;
    profile: string;
    notifications: string;
    calendar: string;
    settings: string;
    help: string;
    search: string;
    connectWallet: string;
    connecting: string;
    disconnectWallet: string;
    switchAccount: string;
    switchNetwork: string;
    copyAddress: string;
    copied: string;
    registerStudent: string;
    viewAll: string;
    openDetails: string;
    cancel: string;
    confirm: string;
    saveChanges: string;
    saving: string;
    loading: string;
    noResults: string;
    replayGuide: string;
    signInWithWallet: string;
    signingIn: string;
    sessionSignedIn: string;
    sessionLockedHint: string;
    themeLight: string;
    themeDark: string;
    skipForNow: string;
    close: string;
    backToHome: string;
    wrongNetwork: string;
    verifiedStudent: string;
    status: string;
    studentId: string;
    walletAddress: string;
    department: string;
    registeredAt: string;
    lastUpdated: string;
    votes: string;
    candidates: string;
  };
  roles: {
    Administrator: string;
    "Approved Student": string;
    "Pending Student": string;
    "Rejected Student": string;
    "Revoked Student": string;
    "Unregistered User": string;
  };
  electionStates: {
    all: string;
    active: string;
    upcoming: string;
    openForCandidates: string;
    completed: string;
    expired: string;
  };
  nav: {
    openMenu: string;
    closeMenu: string;
    searchShortcut: string;
    menuOverview: string;
    menuElections: string;
    menuCalendar: string;
    menuVote: string;
    menuResults: string;
    menuRegister: string;
    menuApply: string;
    menuActivity: string;
    menuProfile: string;
    menuNotifications: string;
    menuSettings: string;
    menuHelp: string;
    menuAdmin: string;
    descOverview: string;
    descElections: string;
    descCalendar: string;
    descVote: string;
    descResults: string;
    descRegister: string;
    descApply: string;
    descActivity: string;
    descProfile: string;
    descNotifications: string;
    descSettings: string;
    descHelp: string;
    descAdmin: string;
    themeLabel: string;
    accountSection: string;
    governanceSection: string;
  };
  dashboard: {
    welcomeBack: string;
    welcomeGuest: string;
    studentHubSubtitle: string;
    unregisteredSubtitle: string;
    quickActions: string;
    browseElections: string;
    viewProfile: string;
    openCalendar: string;
    myActivity: string;
    availableToVote: string;
    upcomingElectionsTitle: string;
    myApplicationsTitle: string;
    upcomingDeadlinesTitle: string;
    recentNotificationsTitle: string;
    recentActivityTitle: string;
    castVoteNow: string;
    alreadyVoted: string;
    noActiveBallots: string;
    noUpcomingElections: string;
    noApplicationsYet: string;
    noDeadlinesSoon: string;
    noRecentNotifications: string;
    noPersonalActivity: string;
    completeRegistrationCta: string;
    pendingApprovalNote: string;
    candidateWindowOpen: string;
    votingEndsIn: string;
    votingStartsIn: string;
  };
  profile: {
    title: string;
    subtitle: string;
    verifiedIdentityTitle: string;
    verifiedIdentityNote: string;
    preferencesTitle: string;
    preferencesSubtitle: string;
    avatarSectionTitle: string;
    avatarModeInitials: string;
    avatarModePreset: string;
    avatarModeUpload: string;
    uploadImageBtn: string;
    removeImageBtn: string;
    imageConstraintNote: string;
    academicUnitLabel: string;
    academicUnitPlaceholder: string;
    bioLabel: string;
    bioPlaceholder: string;
    saveProfileBtn: string;
    signToEditTitle: string;
    signToEditDesc: string;
    candidateHistoryTitle: string;
    candidateHistoryEmpty: string;
    votingActivityTitle: string;
    votingActivityEmpty: string;
    connectPromptTitle: string;
    connectPromptDesc: string;
    accountStatsVotes: string;
    accountStatsApplications: string;
    accountStatsEvents: string;
  };
  notifications: {
    title: string;
    subtitle: string;
    unreadCount: string;
    allCaughtUp: string;
    markAllRead: string;
    markRead: string;
    dismiss: string;
    filterAll: string;
    filterUnread: string;
    categories: {
      all: string;
      registration: string;
      candidate: string;
      election: string;
      deadline: string;
      transaction: string;
      system: string;
    };
    emptyTitle: string;
    emptyDesc: string;
    openCenter: string;
    signToSyncNote: string;
  };
  calendar: {
    title: string;
    subtitle: string;
    monthView: string;
    listView: string;
    previousMonth: string;
    nextMonth: string;
    today: string;
    eventCandidateWindow: string;
    eventVotingWindow: string;
    eventCompleted: string;
    noEventsThisMonth: string;
    noEventsTitle: string;
    derivedNotice: string;
    startsLabel: string;
    endsLabel: string;
  };
  search: {
    placeholder: string;
    title: string;
    hint: string;
    electionsGroup: string;
    candidatesGroup: string;
    emptyQueryHint: string;
    noMatches: string;
    candidateInElection: string;
  };
  settings: {
    title: string;
    subtitle: string;
    appearanceTitle: string;
    appearanceDesc: string;
    lightCardDesc: string;
    darkCardDesc: string;
    languageTitle: string;
    languageDesc: string;
    rtlBadge: string;
    onChainNotice: string;
    notificationsTitle: string;
    notificationsDesc: string;
    deliveryHonestyNotice: string;
    prefRegistration: string;
    prefRegistrationDesc: string;
    prefCandidate: string;
    prefCandidateDesc: string;
    prefElection: string;
    prefElectionDesc: string;
    prefDeadline: string;
    prefDeadlineDesc: string;
    prefTransaction: string;
    prefTransactionDesc: string;
    prefSystem: string;
    prefSystemDesc: string;
    walletTitle: string;
    walletDesc: string;
    networkStatusLabel: string;
    expectedNetworkLabel: string;
    sessionStatusLabel: string;
    connectedLabel: string;
    disconnectedLabel: string;
    securityReminder: string;
    replayOnboardingTitle: string;
    replayOnboardingDesc: string;
  };
  help: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    categoryAll: string;
    categoryOnboarding: string;
    categoryWallet: string;
    categoryVoting: string;
    categoryResults: string;
    categoryTroubleshooting: string;
    stepsLabel: string;
    tipsLabel: string;
    noArticlesMatch: string;
    articles: HelpGuideArticle[];
  };
  confirm: {
    reviewTransactionTitle: string;
    walletLabel: string;
    actionLabel: string;
    targetElectionLabel: string;
    targetCandidateLabel: string;
    blockchainNotice: string;
    proceedButton: string;
    processingButton: string;
  };
  onboarding: {
    badge: string;
    welcomeTitle: string;
    registeredNote: string;
    steps: Array<{ title: string; body: string }>;
    openHelpCenter: string;
    gotIt: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en: {
    common: {
      home: "Overview",
      elections: "Elections",
      vote: "Vote",
      results: "Results",
      register: "Register",
      apply: "Apply",
      activity: "Activity",
      admin: "Admin",
      profile: "Profile",
      notifications: "Notifications",
      calendar: "Calendar",
      settings: "Settings",
      help: "Help Center",
      search: "Search",
      connectWallet: "Connect Wallet",
      connecting: "Connecting...",
      disconnectWallet: "Disconnect",
      switchAccount: "Switch Account",
      switchNetwork: "Switch Network",
      copyAddress: "Copy Address",
      copied: "Copied",
      registerStudent: "Register Student",
      viewAll: "View all",
      openDetails: "Open Details",
      cancel: "Cancel",
      confirm: "Confirm",
      saveChanges: "Save Changes",
      saving: "Saving...",
      loading: "Loading...",
      noResults: "No matching records found",
      replayGuide: "Replay Guide",
      signInWithWallet: "Sign with Wallet",
      signingIn: "Signing...",
      sessionSignedIn: "Session Verified",
      sessionLockedHint: "Sign a free off-chain message with MetaMask to save your preferences and notification states.",
      themeLight: "Light Theme",
      themeDark: "Dark Theme",
      skipForNow: "Skip",
      close: "Close",
      backToHome: "Back to Overview",
      wrongNetwork: "Wrong Network",
      verifiedStudent: "Verified Student",
      status: "Status",
      studentId: "Student ID",
      walletAddress: "Wallet Address",
      department: "Faculty / Department",
      registeredAt: "Registered",
      lastUpdated: "Last Updated",
      votes: "Votes",
      candidates: "Candidates",
    },
    roles: {
      Administrator: "Administrator",
      "Approved Student": "Approved Student",
      "Pending Student": "Pending Student",
      "Rejected Student": "Rejected Student",
      "Revoked Student": "Revoked Student",
      "Unregistered User": "Unregistered Student",
    },
    electionStates: {
      all: "All",
      active: "Active",
      upcoming: "Upcoming",
      openForCandidates: "Open for Candidates",
      completed: "Completed",
      expired: "Expired",
    },
    nav: {
      openMenu: "Open navigation menu",
      closeMenu: "Close navigation menu",
      searchShortcut: "Search elections & candidates",
      menuOverview: "Overview",
      menuElections: "Elections Directory",
      menuCalendar: "Election Calendar",
      menuVote: "Voting Booth",
      menuResults: "Official Results",
      menuRegister: "Student Registration",
      menuApply: "Candidate Application",
      menuActivity: "On-Chain Activity",
      menuProfile: "My Profile",
      menuNotifications: "Notifications",
      menuSettings: "Settings & Language",
      menuHelp: "Help & User Guide",
      menuAdmin: "Admin Governance",
      descOverview: "Personal hub, ballot status, and election lifecycle overview",
      descElections: "Browse live, upcoming, open-for-candidates, and closed ballots",
      descCalendar: "Track on-chain candidate and voting schedule dates",
      descVote: "Cast a cryptographic single vote in active elections",
      descResults: "Inspect audited totals and election outcomes",
      descRegister: "Bind your university student ID to your Ethereum wallet",
      descApply: "Submit your candidacy for upcoming student elections",
      descActivity: "Verify real-time transactions and contract events",
      descProfile: "Manage your avatar, verified student card, and voting history",
      descNotifications: "Alerts for ballots, deadlines, and transaction confirmations",
      descSettings: "Theme, English/French/Arabic language, and wallet settings",
      descHelp: "Step-by-step guides, MetaMask setup, and error solutions",
      descAdmin: "Student approvals, election creation, and tally management",
      themeLabel: "Appearance",
      accountSection: "Account & Workspace",
      governanceSection: "Governance & Elections",
    },
    dashboard: {
      welcomeBack: "Student Hub",
      welcomeGuest: "Connect Wallet for Your Student Hub",
      studentHubSubtitle: "Track your eligible ballots, deadlines, candidate applications, and notifications in one place.",
      unregisteredSubtitle: "Connect your MetaMask wallet and register your student ID to access voting and candidate applications.",
      quickActions: "Quick Actions",
      browseElections: "Browse Elections",
      viewProfile: "View Profile",
      openCalendar: "Election Calendar",
      myActivity: "My Activity",
      availableToVote: "Available to Vote",
      upcomingElectionsTitle: "Upcoming Elections",
      myApplicationsTitle: "My Candidate Applications",
      upcomingDeadlinesTitle: "Upcoming Deadlines",
      recentNotificationsTitle: "Recent Notifications",
      recentActivityTitle: "Recent Personal Activity",
      castVoteNow: "Cast Vote",
      alreadyVoted: "Voted",
      noActiveBallots: "No active elections open for voting right now.",
      noUpcomingElections: "No scheduled upcoming elections at this moment.",
      noApplicationsYet: "You have not submitted any candidate applications yet.",
      noDeadlinesSoon: "No upcoming election deadlines on-chain.",
      noRecentNotifications: "No new notifications right now.",
      noPersonalActivity: "No personal blockchain transactions recorded yet.",
      completeRegistrationCta: "Register Student ID",
      pendingApprovalNote: "Your student registration is pending administrator approval.",
      candidateWindowOpen: "Open for Candidates",
      votingEndsIn: "Voting ends",
      votingStartsIn: "Voting starts",
    },
    profile: {
      title: "Student Profile",
      subtitle: "Verified on-chain student identity alongside your personal display preferences and voting history.",
      verifiedIdentityTitle: "Verified Student Identity",
      verifiedIdentityNote: "Identity fields below come directly from the StudentRegistry smart contract and cannot be edited manually.",
      preferencesTitle: "Display Profile & Avatar",
      preferencesSubtitle: "Customize your profile picture, faculty/department label, and short bio.",
      avatarSectionTitle: "Profile Avatar",
      avatarModeInitials: "Initials",
      avatarModePreset: "Preset Theme",
      avatarModeUpload: "Uploaded Photo",
      uploadImageBtn: "Upload Image",
      removeImageBtn: "Remove Photo",
      imageConstraintNote: "PNG, JPEG, or WebP up to 2 MB.",
      academicUnitLabel: "Faculty / Program (Optional)",
      academicUnitPlaceholder: "e.g., Computer Science — B.Sc.",
      bioLabel: "Public Profile Note / Bio (Optional)",
      bioPlaceholder: "Share a brief introduction visible on your profile card...",
      saveProfileBtn: "Save Profile",
      signToEditTitle: "Wallet Signature Required to Save Changes",
      signToEditDesc: "Sign a free verification message with MetaMask so the server can securely save changes for your wallet.",
      candidateHistoryTitle: "Candidate Application History",
      candidateHistoryEmpty: "You have not applied as a candidate in any election yet.",
      votingActivityTitle: "Personal Voting & Registration Activity",
      votingActivityEmpty: "No personal blockchain events found for this wallet yet.",
      connectPromptTitle: "Connect Your Wallet to View Your Profile",
      connectPromptDesc: "Connect MetaMask to load your verified StudentRegistry details, avatar settings, and activity.",
      accountStatsVotes: "Elections Voted",
      accountStatsApplications: "Applications",
      accountStatsEvents: "On-Chain Events",
    },
    notifications: {
      title: "Notification Center",
      subtitle: "Real alerts derived from your on-chain registration, candidate status, election schedules, and transactions.",
      unreadCount: "unread",
      allCaughtUp: "All caught up",
      markAllRead: "Mark all read",
      markRead: "Mark read",
      dismiss: "Dismiss",
      filterAll: "All",
      filterUnread: "Unread",
      categories: {
        all: "All Categories",
        registration: "Registration",
        candidate: "Candidates",
        election: "Elections",
        deadline: "Deadlines",
        transaction: "Transactions",
        system: "System",
      },
      emptyTitle: "No Notifications",
      emptyDesc: "Updates about your student verification, elections, deadlines, and transactions will appear here.",
      openCenter: "View Notification Center",
      signToSyncNote: "Sign with wallet to persist read/dismissed states across sessions.",
    },
    calendar: {
      title: "Election Calendar",
      subtitle: "Live timeline derived strictly from smart-contract election start and end timestamps.",
      monthView: "Month View",
      listView: "List View",
      previousMonth: "Previous",
      nextMonth: "Next",
      today: "Today",
      eventCandidateWindow: "Candidate Applications Window",
      eventVotingWindow: "Voting Window",
      eventCompleted: "Completed Election",
      noEventsThisMonth: "No election milestones scheduled in this month.",
      noEventsTitle: "No Elections Scheduled",
      derivedNotice: "Dates reflect exact on-chain startTime and endTime timestamps. Elections in Open for Candidates state remain open until voting opens.",
      startsLabel: "Starts",
      endsLabel: "Ends",
    },
    search: {
      placeholder: "Search elections by title or ID, or search candidates...",
      title: "Global Search",
      hint: "Press Esc to close",
      electionsGroup: "Elections",
      candidatesGroup: "Candidates",
      emptyQueryHint: "Type to filter loaded elections and candidates, or choose a status tab above.",
      noMatches: "No matching elections or candidates found.",
      candidateInElection: "Candidate in",
    },
    settings: {
      title: "User Settings",
      subtitle: "Customize appearance, interface language, notification categories, and inspect your wallet connection.",
      appearanceTitle: "Theme & Appearance",
      appearanceDesc: "Switch between Light and Dark VoteChain themes immediately across all pages.",
      lightCardDesc: "Soft luminous surface palette with dark slate contrast.",
      darkCardDesc: "Deep cosmic navy palette with ambient shader highlights.",
      languageTitle: "Interface Language",
      languageDesc: "Translates navigation, controls, settings, and help guides. Automatically enables right-to-left (RTL) layout for Arabic.",
      rtlBadge: "RTL Layout",
      onChainNotice: "Note: On-chain election titles, candidate manifestos, student IDs, wallet addresses, and transaction hashes remain in their original recorded form.",
      notificationsTitle: "In-App Notification Categories",
      notificationsDesc: "Choose which real blockchain and deadline alerts appear in your Notification Center.",
      deliveryHonestyNotice: "In-app alerts are active inside VoteChain. External email and browser push delivery services are not connected in this deployment.",
      prefRegistration: "Student Registration Updates",
      prefRegistrationDesc: "Submission, approval, rejection, and revocation events",
      prefCandidate: "Candidate Application Updates",
      prefCandidateDesc: "Application reviews, approvals, or admin queues",
      prefElection: "Election Lifecycle Changes",
      prefElectionDesc: "Elections opening, closing, or publishing final tallies",
      prefDeadline: "Upcoming Schedule & Deadlines",
      prefDeadlineDesc: "Alerts when voting opens soon or closes within 24 hours",
      prefTransaction: "Transaction Confirmations & Failures",
      prefTransactionDesc: "MetaMask submission confirmations and revert alerts",
      prefSystem: "Account & Network Alerts",
      prefSystemDesc: "Wrong network and session verification reminders",
      walletTitle: "Wallet & Network Diagnostics",
      walletDesc: "Inspect your active MetaMask account, configured chain, and off-chain session verification.",
      networkStatusLabel: "Chain / Network",
      expectedNetworkLabel: "Expected Network",
      sessionStatusLabel: "Off-Chain Account Session",
      connectedLabel: "Connected",
      disconnectedLabel: "Disconnected",
      securityReminder: "VoteChain never requests your private key or Secret Recovery Phrase. Signatures authorize only explicit smart contract or profile actions.",
      replayOnboardingTitle: "Interactive Guide",
      replayOnboardingDesc: "Reopen the step-by-step student walkthrough modal at any time.",
    },
    help: {
      title: "Help Center & User Guide",
      subtitle: "Clear documentation for students and candidates using VoteChain and MetaMask.",
      searchPlaceholder: "Search guides (e.g. MetaMask, candidate, network, results)...",
      categoryAll: "All Topics",
      categoryOnboarding: "Getting Started",
      categoryWallet: "Wallet & Security",
      categoryVoting: "Voting & Candidates",
      categoryResults: "Results & Audits",
      categoryTroubleshooting: "Troubleshooting",
      stepsLabel: "Step-by-Step",
      tipsLabel: "Important Notes",
      noArticlesMatch: "No guide topics match your search.",
      articles: [
        {
          id: "getting-started",
          category: "onboarding",
          title: "Getting Started with VoteChain",
          summary: "Understand the complete election flow from wallet connection to verified ballot casting.",
          steps: [
            "Install MetaMask in your browser and switch to the university network configured for VoteChain.",
            "Connect your wallet using the Connect Wallet button in the top navigation bar.",
            "Register your university Student ID once and wait for administrator approval.",
            "Once approved, apply as a candidate during Open for Candidates windows or cast a vote during Open elections.",
          ],
          tips: [
            "Each Ethereum wallet address binds to one university Student ID on-chain.",
            "Always confirm that the connected account matches your student wallet before transacting.",
          ],
        },
        {
          id: "connecting-metamask",
          category: "wallet",
          title: "Connecting & Managing MetaMask",
          summary: "How MetaMask connects, switches accounts, and verifies network compatibility.",
          steps: [
            "Click Connect Wallet in the top bar and select the MetaMask account you want to use.",
            "If a Wrong Network banner appears, click Switch Network to automatically change to the expected chain.",
            "Switching accounts inside MetaMask automatically returns you to the home page and reloads your role.",
          ],
          tips: [
            "VoteChain never asks for your seed phrase or private key.",
            "Use the Switch Account button in the header whenever you need to choose another MetaMask address.",
          ],
        },
        {
          id: "student-registration",
          category: "onboarding",
          title: "Student Registration & Verification",
          summary: "Submit your full name and Student ID to the StudentRegistry smart contract.",
          steps: [
            "Navigate to Student Registration using the top Register Student button or menu.",
            "Enter your official Full Name and Student ID accurately, then review the confirmation modal.",
            "Confirm the MetaMask transaction. Your status changes to Pending until an administrator approves it.",
          ],
          tips: [
            "Verified identity fields are stored immutably on-chain and cannot be altered later from your profile.",
            "If rejected, review any notice from the election office and verify your wallet and Student ID details.",
          ],
        },
        {
          id: "candidate-application",
          category: "voting",
          title: "Applying as a Candidate",
          summary: "Submit your candidacy statement and optional PDF manifesto/CV before an election begins.",
          steps: [
            "Ensure your student registration status is Approved.",
            "Open Candidate Application from the menu or click Apply inside an election in Open for Candidates state.",
            "Enter your display name, platform summary, and optionally attach a PDF CV.",
            "If attaching a CV, MetaMask first signs a free upload authorization before sending the on-chain application transaction.",
          ],
          tips: [
            "You can track Pending, Approved, or Rejected applications in your Profile or Student Hub.",
          ],
        },
        {
          id: "participating-election",
          category: "voting",
          title: "Participating & Casting Your Vote",
          summary: "How one-person-one-vote works inside active elections.",
          steps: [
            "Open an Active election or go to the Voting Booth.",
            "Select your chosen candidate and click Cast Vote.",
            "Carefully review the Election and Candidate summary in the confirmation modal.",
            "Approve the MetaMask transaction and wait for block confirmation.",
          ],
          tips: [
            "Smart contract rules strictly enforce one vote per approved student per election.",
            "Votes cannot be changed or withdrawn after confirmation on the blockchain.",
          ],
        },
        {
          id: "confirming-transactions",
          category: "wallet",
          title: "Confirming Blockchain Transactions",
          summary: "Understand transaction phases: signature prompt, pending confirmation, and finality.",
          steps: [
            "Awaiting Signature: MetaMask has opened and is waiting for your approval.",
            "Pending Confirmation: Your signed transaction is broadcast and waiting to be mined into a block.",
            "Confirmed: The receipt and transaction hash are recorded and your UI state refreshes automatically.",
          ],
          tips: [
            "Closing or rejecting the MetaMask popup cancels the action safely without spending gas.",
            "Wait for confirmation before submitting a second transaction from the same account.",
          ],
        },
        {
          id: "understanding-results",
          category: "results",
          title: "Understanding Election Results & Audits",
          summary: "How vote tallies are calculated directly from smart contract storage and event logs.",
          steps: [
            "Open Official Results or click into any completed or active election.",
            "Each candidate's vote total comes directly from the Voting smart contract state.",
            "Turnout percentages and winners are computed deterministically from on-chain counts.",
          ],
          tips: [
            "Visit On-Chain Activity to inspect transaction hashes, block numbers, and timestamps for every event.",
          ],
        },
        {
          id: "common-errors",
          category: "troubleshooting",
          title: "Common Wallet & Network Errors",
          summary: "Quick fixes when MetaMask transactions revert or fail to submit.",
          steps: [
            "Wrong Network: Click Switch Network in the warning banner or Settings -> Wallet & Network.",
            "Insufficient Funds / Gas: Ensure your local or testnet MetaMask account has test ETH for gas.",
            "Only Approved Students Allowed: Wait until the administrator approves your registration on-chain.",
            "Already Voted / Already Applied: The contract blocks duplicate ballots or duplicate applications per wallet.",
          ],
          tips: [
            "If MetaMask shows a stale nonce after restarting a local Ganache/Hardhat node, reset account activity in MetaMask Advanced Settings.",
          ],
        },
      ],
    },
    confirm: {
      reviewTransactionTitle: "Confirm Blockchain Action",
      walletLabel: "Connected Wallet",
      actionLabel: "Action",
      targetElectionLabel: "Election",
      targetCandidateLabel: "Candidate",
      blockchainNotice: "This action submits a real transaction to the Ethereum smart contract via MetaMask and cannot be undone once confirmed on-chain.",
      proceedButton: "Continue to MetaMask",
      processingButton: "Waiting for Wallet...",
    },
    onboarding: {
      badge: "Quick Student Guide",
      welcomeTitle: "How VoteChain Works",
      registeredNote: "Registered Student ID",
      steps: [
        {
          title: "1. Wait for Admin Approval",
          body: "Your wallet stays in Pending status until the administrator verifies your Student ID.",
        },
        {
          title: "2. Apply or Prepare",
          body: "Once approved, apply to elections marked Open for Candidates or review upcoming ballots on the Calendar.",
        },
        {
          title: "3. Vote When Open",
          body: "Once voting opens, cast one verifiable on-chain vote per election and track confirmations in Notifications.",
        },
      ],
      openHelpCenter: "Open Full Help Center",
      gotIt: "Got it",
    },
  },

  fr: {
    common: {
      home: "Accueil",
      elections: "Élections",
      vote: "Voter",
      results: "Résultats",
      register: "Inscription",
      apply: "Candidater",
      activity: "Activité",
      admin: "Administration",
      profile: "Profil",
      notifications: "Notifications",
      calendar: "Calendrier",
      settings: "Paramètres",
      help: "Aide",
      search: "Rechercher",
      connectWallet: "Connecter Wallet",
      connecting: "Connexion...",
      disconnectWallet: "Déconnecter",
      switchAccount: "Changer de compte",
      switchNetwork: "Changer de réseau",
      copyAddress: "Copier l'adresse",
      copied: "Copié",
      registerStudent: "Inscrire Étudiant",
      viewAll: "Tout voir",
      openDetails: "Voir détails",
      cancel: "Annuler",
      confirm: "Confirmer",
      saveChanges: "Enregistrer",
      saving: "Enregistrement...",
      loading: "Chargement...",
      noResults: "Aucun résultat trouvé",
      replayGuide: "Revoir le guide",
      signInWithWallet: "Signer avec Wallet",
      signingIn: "Signature...",
      sessionSignedIn: "Session vérifiée",
      sessionLockedHint: "Signez un message gratuit hors chaîne avec MetaMask pour enregistrer vos préférences et l'état de vos notifications.",
      themeLight: "Thème clair",
      themeDark: "Thème sombre",
      skipForNow: "Passer",
      close: "Fermer",
      backToHome: "Retour à l'accueil",
      wrongNetwork: "Mauvais réseau",
      verifiedStudent: "Étudiant vérifié",
      status: "Statut",
      studentId: "ID Étudiant",
      walletAddress: "Adresse Wallet",
      department: "Faculté / Département",
      registeredAt: "Inscrit le",
      lastUpdated: "Mis à jour",
      votes: "Voix",
      candidates: "Candidats",
    },
    roles: {
      Administrator: "Administrateur",
      "Approved Student": "Étudiant approuvé",
      "Pending Student": "Étudiant en attente",
      "Rejected Student": "Étudiant refusé",
      "Revoked Student": "Étudiant révoqué",
      "Unregistered User": "Étudiant non inscrit",
    },
    electionStates: {
      all: "Toutes",
      active: "Actives",
      upcoming: "À venir",
      openForCandidates: "Ouvert aux candidatures",
      completed: "Terminées",
      expired: "Expirées",
    },
    nav: {
      openMenu: "Ouvrir le menu",
      closeMenu: "Fermer le menu",
      searchShortcut: "Rechercher élections & candidats",
      menuOverview: "Vue d'ensemble",
      menuElections: "Répertoire des élections",
      menuCalendar: "Calendrier électoral",
      menuVote: "Bureau de vote",
      menuResults: "Résultats officiels",
      menuRegister: "Inscription étudiante",
      menuApply: "Candidature",
      menuActivity: "Activité on-chain",
      menuProfile: "Mon Profil",
      menuNotifications: "Notifications",
      menuSettings: "Paramètres & Langue",
      menuHelp: "Aide & Guide utilisateur",
      menuAdmin: "Administration",
      descOverview: "Espace personnel, scrutins disponibles et cycle des élections",
      descElections: "Consulter les scrutins ouverts, à venir ou clôturés",
      descCalendar: "Suivre les dates officielles de candidature et de vote",
      descVote: "Déposer un vote unique vérifiable dans les scrutins actifs",
      descResults: "Vérifier les totaux audités et les résultats officiels",
      descRegister: "Associer votre numéro étudiant à votre portefeuille Ethereum",
      descApply: "Soumettre votre candidature aux élections étudiantes",
      descActivity: "Consulter les transactions et événements en temps réel",
      descProfile: "Gérer votre avatar, carte étudiante vérifiée et historique",
      descNotifications: "Alertes d'élections, échéances et confirmations de transactions",
      descSettings: "Thème, langue (FR/EN/AR) et paramètres du portefeuille",
      descHelp: "Guides pas à pas, configuration MetaMask et résolution d'erreurs",
      descAdmin: "Validation étudiante, création d'élections et gestion des scrutins",
      themeLabel: "Apparence",
      accountSection: "Compte & Espace personnel",
      governanceSection: "Gouvernance & Élections",
    },
    dashboard: {
      welcomeBack: "Espace Étudiant",
      welcomeGuest: "Connectez votre Wallet pour accéder à votre espace",
      studentHubSubtitle: "Suivez vos scrutins ouverts, échéances, candidatures et notifications au même endroit.",
      unregisteredSubtitle: "Connectez MetaMask et enregistrez votre ID étudiant pour voter ou déposer une candidature.",
      quickActions: "Actions rapides",
      browseElections: "Voir les élections",
      viewProfile: "Voir le profil",
      openCalendar: "Calendrier électoral",
      myActivity: "Mon activité",
      availableToVote: "Ouverts au vote",
      upcomingElectionsTitle: "Élections à venir",
      myApplicationsTitle: "Mes candidatures",
      upcomingDeadlinesTitle: "Échéances à venir",
      recentNotificationsTitle: "Notifications récentes",
      recentActivityTitle: "Activité personnelle récente",
      castVoteNow: "Voter maintenant",
      alreadyVoted: "A voté",
      noActiveBallots: "Aucune élection active ouverte au vote pour le moment.",
      noUpcomingElections: "Aucune élection programmée prochainement.",
      noApplicationsYet: "Vous n'avez pas encore déposé de candidature.",
      noDeadlinesSoon: "Aucune échéance électorale proche.",
      noRecentNotifications: "Aucune nouvelle notification pour le moment.",
      noPersonalActivity: "Aucune transaction personnelle enregistrée sur la blockchain.",
      completeRegistrationCta: "Inscrire mon ID étudiant",
      pendingApprovalNote: "Votre inscription étudiante est en attente de validation par l'administrateur.",
      candidateWindowOpen: "Ouvert aux candidatures",
      votingEndsIn: "Fin du vote",
      votingStartsIn: "Début du vote",
    },
    profile: {
      title: "Profil Étudiant",
      subtitle: "Identité étudiante vérifiée sur la blockchain accompagnée de vos préférences et de votre historique.",
      verifiedIdentityTitle: "Identité étudiante vérifiée",
      verifiedIdentityNote: "Les informations ci-dessous proviennent du contrat StudentRegistry et ne peuvent pas être modifiées manuellement.",
      preferencesTitle: "Profil public & Avatar",
      preferencesSubtitle: "Personnalisez votre photo de profil, faculté et présentation.",
      avatarSectionTitle: "Avatar du profil",
      avatarModeInitials: "Initiales",
      avatarModePreset: "Thème prédéfini",
      avatarModeUpload: "Photo importée",
      uploadImageBtn: "Importer une image",
      removeImageBtn: "Supprimer la photo",
      imageConstraintNote: "PNG, JPEG ou WebP jusqu'à 2 Mo.",
      academicUnitLabel: "Faculté / Filière (Optionnel)",
      academicUnitPlaceholder: "ex. Informatique — Licence",
      bioLabel: "Présentation / Bio (Optionnel)",
      bioPlaceholder: "Courte présentation affichée sur votre carte de profil...",
      saveProfileBtn: "Enregistrer le profil",
      signToEditTitle: "Signature Wallet requise pour enregistrer",
      signToEditDesc: "Signez un message gratuit dans MetaMask pour autoriser l'enregistrement sécurisé de vos modifications.",
      candidateHistoryTitle: "Historique de candidatures",
      candidateHistoryEmpty: "Vous n'avez encore postulé à aucune élection.",
      votingActivityTitle: "Historique personnel de vote et d'inscription",
      votingActivityEmpty: "Aucun événement personnel enregistré pour ce wallet.",
      connectPromptTitle: "Connectez votre Wallet pour accéder au profil",
      connectPromptDesc: "Connectez MetaMask pour charger votre identité vérifiée, votre avatar et votre historique.",
      accountStatsVotes: "Votes exprimés",
      accountStatsApplications: "Candidatures",
      accountStatsEvents: "Événements on-chain",
    },
    notifications: {
      title: "Centre de notifications",
      subtitle: "Alertes réelles issues de votre inscription, candidatures, calendrier électoral et transactions.",
      unreadCount: "non lue(s)",
      allCaughtUp: "Tout est à jour",
      markAllRead: "Tout marquer comme lu",
      markRead: "Marquer lu",
      dismiss: "Masquer",
      filterAll: "Toutes",
      filterUnread: "Non lues",
      categories: {
        all: "Toutes les catégories",
        registration: "Inscription",
        candidate: "Candidatures",
        election: "Élections",
        deadline: "Échéances",
        transaction: "Transactions",
        system: "Système",
      },
      emptyTitle: "Aucune notification",
      emptyDesc: "Les alertes liées à votre vérification, aux scrutins et aux transactions apparaîtront ici.",
      openCenter: "Ouvrir le centre de notifications",
      signToSyncNote: "Signez avec votre wallet pour conserver les notifications lues ou masquées.",
    },
    calendar: {
      title: "Calendrier électoral",
      subtitle: "Planning calculé directement depuis les horodatages on-chain des élections.",
      monthView: "Vue mensuelle",
      listView: "Vue liste",
      previousMonth: "Précédent",
      nextMonth: "Suivant",
      today: "Aujourd'hui",
      eventCandidateWindow: "Période de candidatures",
      eventVotingWindow: "Période de vote",
      eventCompleted: "Élection terminée",
      noEventsThisMonth: "Aucune échéance électorale ce mois-ci.",
      noEventsTitle: "Aucune élection planifiée",
      derivedNotice: "Les dates reflètent exactement startTime et endTime sur le contrat. Les élections en attente de publication restent ouvertes aux candidatures jusqu'à startTime.",
      startsLabel: "Début",
      endsLabel: "Fin",
    },
    search: {
      placeholder: "Rechercher une élection par titre ou ID, ou un candidat...",
      title: "Recherche globale",
      hint: "Appuyez sur Échap pour fermer",
      electionsGroup: "Élections",
      candidatesGroup: "Candidats",
      emptyQueryHint: "Saisissez un mot-clé ou sélectionnez un filtre de statut ci-dessus.",
      noMatches: "Aucune élection ou candidat correspondant.",
      candidateInElection: "Candidat dans",
    },
    settings: {
      title: "Paramètres utilisateur",
      subtitle: "Personnalisez l'apparence, la langue, les préférences d'alerte et vérifiez l'état de votre wallet.",
      appearanceTitle: "Thème & Apparence",
      appearanceDesc: "Passez du thème clair au thème sombre instantanément sur toute l'application.",
      lightCardDesc: "Palette lumineuse douce avec contraste ardoise foncé.",
      darkCardDesc: "Palette bleu nuit profonde avec fond shader animé.",
      languageTitle: "Langue de l'interface",
      languageDesc: "Traduit les menus, contrôles, paramètres et guides d'aide. Active automatiquement le mode droite-à-gauche (RTL) pour l'arabe.",
      rtlBadge: "Mise en page RTL",
      onChainNotice: "Note : les titres d'élections, descriptions, IDs étudiants, adresses et hashes on-chain restent dans leur forme d'origine.",
      notificationsTitle: "Catégories de notifications intégrées",
      notificationsDesc: "Choisissez les alertes réelles à afficher dans votre centre de notifications.",
      deliveryHonestyNotice: "Les alertes intégrées dans VoteChain sont actives. L'envoi externe par e-mail ou push navigateur n'est pas connecté sur ce déploiement.",
      prefRegistration: "Mises à jour d'inscription",
      prefRegistrationDesc: "Soumission, approbation, refus et révocation étudiante",
      prefCandidate: "Mises à jour des candidatures",
      prefCandidateDesc: "Validation ou files d'attente de candidature",
      prefElection: "Changements d'état des élections",
      prefElectionDesc: "Ouverture, clôture ou publication des résultats",
      prefDeadline: "Échéances à venir",
      prefDeadlineDesc: "Alertes lorsqu'un vote ouvre bientôt ou se termine sous 24h",
      prefTransaction: "Confirmations et échecs de transactions",
      prefTransactionDesc: "Statut des signatures et confirmations MetaMask",
      prefSystem: "Alertes système et réseau",
      prefSystemDesc: "Avertissements réseau ou session wallet",
      walletTitle: "Wallet & Diagnostics réseau",
      walletDesc: "Consultez votre adresse MetaMask connectée, le réseau attendu et l'état de la session.",
      networkStatusLabel: "Chaîne / Réseau",
      expectedNetworkLabel: "Réseau attendu",
      sessionStatusLabel: "Session hors chaîne",
      connectedLabel: "Connecté",
      disconnectedLabel: "Déconnecté",
      securityReminder: "VoteChain ne demande jamais votre clé privée ni votre phrase de récupération.",
      replayOnboardingTitle: "Guide interactif",
      replayOnboardingDesc: "Rouvrir la visite guidée étudiante étape par étape à tout moment.",
    },
    help: {
      title: "Centre d'aide & Guide",
      subtitle: "Documentation complète pour les étudiants et candidats utilisant VoteChain avec MetaMask.",
      searchPlaceholder: "Rechercher dans l'aide (MetaMask, candidat, réseau, résultats)...",
      categoryAll: "Tous les sujets",
      categoryOnboarding: "Démarrage",
      categoryWallet: "Wallet & Sécurité",
      categoryVoting: "Vote & Candidatures",
      categoryResults: "Résultats & Audits",
      categoryTroubleshooting: "Dépannage",
      stepsLabel: "Étape par étape",
      tipsLabel: "Points clés",
      noArticlesMatch: "Aucun guide ne correspond à votre recherche.",
      articles: [
        {
          id: "getting-started",
          category: "onboarding",
          title: "Démarrer avec VoteChain",
          summary: "Comprendre le parcours complet de la connexion MetaMask jusqu'au vote vérifié.",
          steps: [
            "Installez MetaMask dans votre navigateur et sélectionnez le réseau configuré pour VoteChain.",
            "Connectez votre portefeuille via le bouton Connecter Wallet en haut.",
            "Enregistrez votre ID étudiant une fois et attendez l'approbation de l'administrateur.",
            "Une fois approuvé, candidatez aux élections ouvertes aux candidatures ou votez lors des scrutins actifs.",
          ],
          tips: [
            "Chaque adresse Ethereum est liée à un seul ID étudiant sur la blockchain.",
            "Vérifiez toujours le compte MetaMask actif avant de signer une transaction.",
          ],
        },
        {
          id: "connecting-metamask",
          category: "wallet",
          title: "Connecter et gérer MetaMask",
          summary: "Connexion du portefeuille, changement de compte et vérification du réseau.",
          steps: [
            "Cliquez sur Connecter Wallet puis choisissez votre compte MetaMask étudiant.",
            "Si une alerte Mauvais réseau apparaît, cliquez sur Changer de réseau.",
            "Changer de compte dans MetaMask vous ramène automatiquement à l'accueil.",
          ],
          tips: [
            "VoteChain ne demande jamais votre phrase secrète.",
            "Utilisez Changer de compte dans le menu pour sélectionner un autre portefeuille.",
          ],
        },
        {
          id: "student-registration",
          category: "onboarding",
          title: "Inscription et vérification étudiante",
          summary: "Enregistrer votre nom complet et votre ID étudiant dans StudentRegistry.",
          steps: [
            "Ouvrez Inscription depuis le bouton dédié ou le menu.",
            "Saisissez votre nom officiel et votre numéro étudiant puis validez la fenêtre de confirmation.",
            "Signez dans MetaMask. Votre statut passe en En attente jusqu'à validation.",
          ],
          tips: [
            "Les données vérifiées sont immuables sur le contrat intelligent.",
          ],
        },
        {
          id: "candidate-application",
          category: "voting",
          title: "Déposer une candidature",
          summary: "Présenter votre candidature et votre CV PDF optionnel avant l'ouverture du vote.",
          steps: [
            "Assurez-vous d'avoir le statut Étudiant approuvé.",
            "Ouvrez Candidater ou sélectionnez une élection ouverte aux candidatures.",
            "Rédigez votre présentation et joignez éventuellement un CV PDF.",
            "Validez l'autorisation de dépôt puis la transaction de candidature sur MetaMask.",
          ],
          tips: [
            "Suivez l'état de vos candidatures depuis votre Profil ou votre Espace Étudiant.",
          ],
        },
        {
          id: "participating-election",
          category: "voting",
          title: "Participer et voter dans une élection",
          summary: "Principe d'un vote unique vérifiable par étudiant approuvé.",
          steps: [
            "Accédez à une élection Active ou au Bureau de vote.",
            "Sélectionnez votre candidat puis cliquez sur Voter.",
            "Vérifiez le récapitulatif et confirmez dans MetaMask.",
          ],
          tips: [
            "Un vote confirmé sur la blockchain est définitif et ne peut être modifié.",
          ],
        },
        {
          id: "confirming-transactions",
          category: "wallet",
          title: "Comprendre les confirmations blockchain",
          summary: "Étapes d'une transaction : signature, attente de bloc et confirmation finale.",
          steps: [
            "En attente de signature : MetaMask attend votre validation.",
            "En attente de confirmation : la transaction est envoyée au réseau.",
            "Confirmée : le reçu et le hash sont enregistrés et l'interface se met à jour.",
          ],
          tips: [
            "Refuser la fenêtre MetaMask annule proprement l'action sans frais.",
          ],
        },
        {
          id: "understanding-results",
          category: "results",
          title: "Comprendre les résultats officiels",
          summary: "Calcul déterministe des totaux directement depuis les contrats intelligents.",
          steps: [
            "Ouvrez Résultats officiels ou le détail d'une élection.",
            "Chaque score provient directement de la lecture du contrat Voting.",
            "Inspectez Activité on-chain pour vérifier chaque événement horodaté.",
          ],
          tips: [
            "Aucun résultat n'est modifiable hors chaîne après la clôture.",
          ],
        },
        {
          id: "common-errors",
          category: "troubleshooting",
          title: "Erreurs courantes Wallet & Réseau",
          summary: "Solutions rapides en cas d'erreur de réseau ou de rejet de transaction.",
          steps: [
            "Mauvais réseau : utilisez Changer de réseau pour revenir sur la chaîne configurée.",
            "Fonds insuffisants : vérifiez que votre compte dispose d'ETH de test pour le gas.",
            "Action non autorisée : vérifiez votre statut Étudiant approuvé ou administrateur.",
          ],
          tips: [
            "En cas de nonce bloqué après redémarrage d'un nœud local, effacez les données d'activité dans les paramètres avancés de MetaMask.",
          ],
        },
      ],
    },
    confirm: {
      reviewTransactionTitle: "Confirmer l'action blockchain",
      walletLabel: "Wallet connecté",
      actionLabel: "Action",
      targetElectionLabel: "Élection",
      targetCandidateLabel: "Candidat",
      blockchainNotice: "Cette opération envoie une transaction réelle au contrat intelligent via MetaMask et sera irréversible une fois confirmée.",
      proceedButton: "Continuer vers MetaMask",
      processingButton: "En attente du Wallet...",
    },
    onboarding: {
      badge: "Guide rapide étudiant",
      welcomeTitle: "Comment fonctionne VoteChain",
      registeredNote: "ID Étudiant enregistré",
      steps: [
        {
          title: "1. Validation administrateur",
          body: "Votre dossier reste en attente jusqu'à la vérification de votre ID étudiant.",
        },
        {
          title: "2. Candidater ou consulter",
          body: "Une fois approuvé, candidatez aux élections ouvertes ou consultez le Calendrier électoral.",
        },
        {
          title: "3. Voter en toute transparence",
          body: "Dès l'ouverture du scrutin, exprimez votre vote unique vérifiable sur la blockchain.",
        },
      ],
      openHelpCenter: "Ouvrir le Centre d'aide",
      gotIt: "Compris",
    },
  },

  ar: {
    common: {
      home: "الرئيسية",
      elections: "الانتخابات",
      vote: "التصويت",
      results: "النتائج",
      register: "التسجيل",
      apply: "الترشح",
      activity: "النشاط",
      admin: "الإدارة",
      profile: "الملف الشخصي",
      notifications: "الإشعارات",
      calendar: "التقويم",
      settings: "الإعدادات",
      help: "مركز المساعدة",
      search: "بحث",
      connectWallet: "ربط المحفظة",
      connecting: "جارٍ الربط...",
      disconnectWallet: "فصل المحفظة",
      switchAccount: "تبديل الحساب",
      switchNetwork: "تبديل الشبكة",
      copyAddress: "نسخ العنوان",
      copied: "تم النسخ",
      registerStudent: "تسجيل طالب",
      viewAll: "عرض الكل",
      openDetails: "التفاصيل",
      cancel: "إلغاء",
      confirm: "تأكيد",
      saveChanges: "حفظ التغييرات",
      saving: "جارٍ الحفظ...",
      loading: "جارٍ التحميل...",
      noResults: "لا توجد نتائج مطابقة",
      replayGuide: "إعادة عرض الدليل",
      signInWithWallet: "توقيع الجلسة بالمحفظة",
      signingIn: "جارٍ التوقيع...",
      sessionSignedIn: "جلسة موثقة",
      sessionLockedHint: "وقّع رسالة مجانية عبر MetaMask لحفظ تعديلات ملفك الشخصي وإعدادات الإشعارات بأمان.",
      themeLight: "الوضع الفاتح",
      themeDark: "الوضع الداكن",
      skipForNow: "تخطي",
      close: "إغلاق",
      backToHome: "العودة للرئيسية",
      wrongNetwork: "شبكة غير صحيحة",
      verifiedStudent: "طالب موثق",
      status: "الحالة",
      studentId: "الرقم الجامعي",
      walletAddress: "عنوان المحفظة",
      department: "الكلية / القسم",
      registeredAt: "تاريخ التسجيل",
      lastUpdated: "آخر تحديث",
      votes: "الأصوات",
      candidates: "المرشحون",
    },
    roles: {
      Administrator: "مدير النظام",
      "Approved Student": "طالب معتمد",
      "Pending Student": "طلب قيد المراجعة",
      "Rejected Student": "طلب مرفوض",
      "Revoked Student": "حساب ملغى",
      "Unregistered User": "طالب غير مسجل",
    },
    electionStates: {
      all: "الكل",
      active: "نشطة",
      upcoming: "قادمة",
      openForCandidates: "مفتوحة للترشح",
      completed: "مكتملة",
      expired: "منتهية",
    },
    nav: {
      openMenu: "فتح قائمة التنقل",
      closeMenu: "إغلاق قائمة التنقل",
      searchShortcut: "ابحث عن الانتخابات والمرشحين",
      menuOverview: "لوحة الطالب والرئيسية",
      menuElections: "دليل الانتخابات",
      menuCalendar: "التقويم الانتخابي",
      menuVote: "غرفة التصويت",
      menuResults: "النتائج الرسمية",
      menuRegister: "تسجيل الطالب",
      menuApply: "تقديم طلب الترشح",
      menuActivity: "سجل البلوكشين",
      menuProfile: "ملفي الشخصي",
      menuNotifications: "مركز الإشعارات",
      menuSettings: "الإعدادات واللغة",
      menuHelp: "مركز المساعدة والدليل",
      menuAdmin: "لوحة الإدارة",
      descOverview: "مساحتك الشخصية وحالة الاقتراع ودورة حياة الانتخابات",
      descElections: "استعرض الانتخابات النشطة والقادمة والمفتوحة للترشح والمكتملة",
      descCalendar: "تابع مواعيد الترشح والتصويت المسجلة على العقد الذكي",
      descVote: "أدلِ بصوتك الوحيد الموثق في الانتخابات المفتوحة",
      descResults: "راجع إحصاءات الأصوات والنتائج الرسمية الموثقة",
      descRegister: "اربط رقمك الجامعي بعنوان محفظة إيثريوم الخاصة بك",
      descApply: "قدّم ترشحك للانتخابات الطلابية القادمة",
      descActivity: "تتبع المعاملات والأحداث المباشرة على البلوكشين",
      descProfile: "تخصيص صورتك الشخصية ومراجعة هويتك وسجل مشاركتك",
      descNotifications: "تنبيهات الاقتراع والمواعيد النهائية وتأكيدات المعاملات",
      descSettings: "المظهر واللغة العربية/الإنجليزية/الفرنسية وفحص المحفظة",
      descHelp: "أدلة خطوة بخطوة لإعداد MetaMask وحل الأخطاء الشائعة",
      descAdmin: "اعتماد الطلاب وإنشاء الانتخابات وإدارة الفرز",
      themeLabel: "المظهر",
      accountSection: "الحساب ومساحة العمل",
      governanceSection: "الحوكمة والانتخابات",
    },
    dashboard: {
      welcomeBack: "مركز الطالب",
      welcomeGuest: "اربط محفظتك للوصول إلى مركز الطالب",
      studentHubSubtitle: "تابع الانتخابات المتاحة للتصويت والمواعيد القادمة وطلبات الترشح والإشعارات في مكان واحد.",
      unregisteredSubtitle: "اربط محفظة MetaMask وسجّل رقمك الجامعي للمشاركة في التصويت أو الترشح.",
      quickActions: "إجراءات سريعة",
      browseElections: "تصفح الانتخابات",
      viewProfile: "عرض الملف الشخصي",
      openCalendar: "التقويم الانتخابي",
      myActivity: "سجل نشاطي",
      availableToVote: "متاح للتصويت الآن",
      upcomingElectionsTitle: "الانتخابات القادمة",
      myApplicationsTitle: "طلبات ترشحي",
      upcomingDeadlinesTitle: "المواعيد النهائية القادمة",
      recentNotificationsTitle: "أحدث الإشعارات",
      recentActivityTitle: "أحدث نشاط شخصي",
      castVoteNow: "صوّت الآن",
      alreadyVoted: "تم التصويت",
      noActiveBallots: "لا توجد انتخابات مفتوحة للتصويت حالياً.",
      noUpcomingElections: "لا توجد انتخابات مجدولة قادمة حالياً.",
      noApplicationsYet: "لم تقدّم أي طلبات ترشح بعد.",
      noDeadlinesSoon: "لا توجد مواعيد انتخابية قريبة.",
      noRecentNotifications: "لا توجد إشعارات جديدة حالياً.",
      noPersonalActivity: "لا توجد معاملات شخصية مسجلة على البلوكشين بعد.",
      completeRegistrationCta: "تسجيل الرقم الجامعي",
      pendingApprovalNote: "طلب تسجيلك بانتظار موافقة مدير النظام على العقد الذكي.",
      candidateWindowOpen: "مفتوحة للترشح",
      votingEndsIn: "ينتهي التصويت",
      votingStartsIn: "يبدأ التصويت",
    },
    profile: {
      title: "الملف الشخصي للطالب",
      subtitle: "هويتك الجامعية الموثقة على البلوكشين مع تفضيلات العرض وسجل المشاركة الشخصي.",
      verifiedIdentityTitle: "الهوية الجامعية الموثقة",
      verifiedIdentityNote: "تُجلب الحقول التالية مباشرة من عقد StudentRegistry الذكي ولا يمكن تعديلها يدوياً.",
      preferencesTitle: "تخصيص العرض والصورة الشخصية",
      preferencesSubtitle: "اختر صورتك الشخصية والكلية ونبذة تعريفية مختصرة.",
      avatarSectionTitle: "الصورة الشخصية",
      avatarModeInitials: "الأحرف الأولى",
      avatarModePreset: "نمط جاهز",
      avatarModeUpload: "صورة مرفوعة",
      uploadImageBtn: "رفع صورة",
      removeImageBtn: "إزالة الصورة",
      imageConstraintNote: "صيغ PNG أو JPEG أو WebP بحجم أقصى 2 ميغابايت.",
      academicUnitLabel: "الكلية / التخصص (اختياري)",
      academicUnitPlaceholder: "مثال: علوم الحاسوب",
      bioLabel: "نبذة تعريفية (اختياري)",
      bioPlaceholder: "أضف وصفاً مختصراً يظهر في بطاقة ملفك الشخصي...",
      saveProfileBtn: "حفظ الملف الشخصي",
      signToEditTitle: "توقيع المحفظة مطلوب لحفظ التعديلات",
      signToEditDesc: "وقّع رسالة تحقق مجانية عبر MetaMask ليتمكن الخادم من حفظ تعديلات محفظتك بأمان.",
      candidateHistoryTitle: "سجل طلبات الترشح",
      candidateHistoryEmpty: "لم تتقدم كمرشح في أي انتخابات بعد.",
      votingActivityTitle: "سجل التصويت والتسجيل الشخصي",
      votingActivityEmpty: "لا توجد أحداث بلوكشين شخصية مسجلة لهذه المحفظة.",
      connectPromptTitle: "اربط محفظتك لعرض الملف الشخصي",
      connectPromptDesc: "اربط MetaMask لتحميل بيانات تسجيلك الموثقة وإعدادات الصورة وسجل النشاط.",
      accountStatsVotes: "مرات التصويت",
      accountStatsApplications: "طلبات الترشح",
      accountStatsEvents: "الأحداث المسجلة",
    },
    notifications: {
      title: "مركز الإشعارات",
      subtitle: "تنبيهات حقيقية مستمدة من حالة التسجيل والترشح ومواعيد الانتخابات والمعاملات.",
      unreadCount: "غير مقروءة",
      allCaughtUp: "تمت قراءة جميع الإشعارات",
      markAllRead: "تحديد الكل كمقروء",
      markRead: "تحديد كمقروء",
      dismiss: "إخفاء",
      filterAll: "الكل",
      filterUnread: "غير المقروءة",
      categories: {
        all: "كل الفئات",
        registration: "التسجيل",
        candidate: "الترشح",
        election: "الانتخابات",
        deadline: "المواعيد",
        transaction: "المعاملات",
        system: "النظام",
      },
      emptyTitle: "لا توجد إشعارات",
      emptyDesc: "ستظهر هنا تحديثات حالة التسجيل والترشح والمواعيد وتأكيدات المعاملات.",
      openCenter: "فتح مركز الإشعارات",
      signToSyncNote: "وقّع بالمحفظة لحفظ حالة قراءة وإخفاء الإشعارات عبر الجلسات.",
    },
    calendar: {
      title: "التقويم الانتخابي",
      subtitle: "جدول زمني مستمد بدقة من أوقات البداية والنهاية المسجلة على العقود الذكية.",
      monthView: "عرض شهري",
      listView: "عرض قائمة",
      previousMonth: "الشهر السابق",
      nextMonth: "الشهر التالي",
      today: "اليوم",
      eventCandidateWindow: "فترة استقبال طلبات الترشح",
      eventVotingWindow: "فترة التصويت",
      eventCompleted: "انتخابات مكتملة",
      noEventsThisMonth: "لا توجد أحداث انتخابية مجدولة في هذا الشهر.",
      noEventsTitle: "لا توجد انتخابات مجدولة",
      derivedNotice: "تعكس التواريخ قيم startTime و endTime المسجلة على البلوكشين بدقة.",
      startsLabel: "يبدأ",
      endsLabel: "ينتهي",
    },
    search: {
      placeholder: "ابحث عن انتخابات بالعنوان أو الرقم، أو عن المرشحين...",
      title: "البحث الشامل",
      hint: "اضغط Esc للإغلاق",
      electionsGroup: "الانتخابات",
      candidatesGroup: "المرشحون",
      emptyQueryHint: "اكتب للبحث في الانتخابات والمرشحين المحمّلين أو اختر مرشح الحالة أعلاه.",
      noMatches: "لم يتم العثور على انتخابات أو مرشحين مطابقين.",
      candidateInElection: "مرشح في",
    },
    settings: {
      title: "إعدادات الحساب",
      subtitle: "تخصيص المظهر واللغة وفئات الإشعارات ومراجعة اتصال المحفظة والشبكة.",
      appearanceTitle: "المظهر والسمة",
      appearanceDesc: "بدّل بين الوضع الفاتح والوضع الداكن فوراً عبر جميع الصفحات.",
      lightCardDesc: "ألوان ناعمة ومشرقة بتباين واضح للقراءة.",
      darkCardDesc: "ألوان داكنة عميقة متناسقة مع الخلفية التفاعلية.",
      languageTitle: "لغة الواجهة",
      languageDesc: "يترجم القوائم والأزرار والإعدادات وأدلة المساعدة مع تفعيل الاتجاه من اليمين لليسار (RTL) تلقائياً للعربية.",
      rtlBadge: "اتجاه من اليمين لليسار",
      onChainNotice: "ملاحظة: تبقى عناوين الانتخابات وأوصاف المرشحين والأرقام الجامعية وعناوين المحافظ وتجزئات المعاملات بصيغتها الأصلية المسجلة على البلوكشين.",
      notificationsTitle: "فئات الإشعارات داخل التطبيق",
      notificationsDesc: "حدد أنواع التنبيهات الحقيقية التي ترغب بظهورها في مركز الإشعارات.",
      deliveryHonestyNotice: "التنبيهات داخل التطبيق مفعلة بالكامل. لا تتصل هذه النسخة بخدمات إرسال بريد إلكتروني أو إشعارات دفع خارجية.",
      prefRegistration: "تحديثات تسجيل الطالب",
      prefRegistrationDesc: "إشعارات التقديم والموافقة والرفض والإلغاء",
      prefCandidate: "تحديثات طلبات الترشح",
      prefCandidateDesc: "مراجعة الطلبات والاعتماد أو قوائم انتظار الإدارة",
      prefElection: "تغييرات حالة الانتخابات",
      prefElectionDesc: "فتح الانتخابات وإغلاقها ونشر النتائج",
      prefDeadline: "تنبيهات المواعيد القادمة",
      prefDeadlineDesc: "تنبيه عند اقتراب فتح التصويت أو انتهائه خلال 24 ساعة",
      prefTransaction: "تأكيدات وإخفاقات المعاملات",
      prefTransactionDesc: "تأكيد معاملات MetaMask أو أسباب رفضها",
      prefSystem: "تنبيهات المحفظة والشبكة",
      prefSystemDesc: "تحذيرات الشبكة غير الصحيحة وحالة الجلسة",
      walletTitle: "معلومات المحفظة والشبكة",
      walletDesc: "راجع عنوان MetaMask المتصل والشبكة المطلوبة وحالة جلسة التوقيع.",
      networkStatusLabel: "الشبكة الحالية",
      expectedNetworkLabel: "الشبكة المطلوبة",
      sessionStatusLabel: "جلسة التخصيص الموقّعة",
      connectedLabel: "متصل",
      disconnectedLabel: "غير متصل",
      securityReminder: "لا يطلب VoteChain مطلقاً مفتاحك الخاص أو عبارة الاسترداد السرية.",
      replayOnboardingTitle: "الدليل التفاعلي",
      replayOnboardingDesc: "أعد فتح دليل الخطوات السريعة للطالب في أي وقت.",
    },
    help: {
      title: "مركز المساعدة ودليل الاستخدام",
      subtitle: "شروحات واضحة للطلاب والمرشحين لاستخدام VoteChain و MetaMask بأمان.",
      searchPlaceholder: "ابحث في الأدلة (MetaMask، الترشح، الشبكة، النتائج)...",
      categoryAll: "جميع المواضيع",
      categoryOnboarding: "البداية والتسجيل",
      categoryWallet: "المحفظة والأمان",
      categoryVoting: "التصويت والترشح",
      categoryResults: "النتائج والتدقيق",
      categoryTroubleshooting: "حل المشكلات",
      stepsLabel: "الخطوات",
      tipsLabel: "ملاحظات مهمة",
      noArticlesMatch: "لا توجد مواضيع مطابقة لبحثك.",
      articles: [
        {
          id: "getting-started",
          category: "onboarding",
          title: "البدء في استخدام VoteChain",
          summary: "فهم المسار الكامل من ربط المحفظة حتى الإدلاء بصوت موثق.",
          steps: [
            "ثبّت إضافة MetaMask واختر شبكة البلوكشين المخصصة للجامعة.",
            "اربط محفظتك عبر زر ربط المحفظة في الشريط العلوي.",
            "سجّل رقمك الجامعي لمرة واحدة وانتظر اعتماد الإدارة.",
            "بعد الاعتماد يمكنك الترشح في الانتخابات المفتوحة للترشح أو التصويت عند فتح الاقتراع.",
          ],
          tips: [
            "يرتبط كل عنوان محفظة برقم جامعي واحد فقط على البلوكشين.",
            "تأكد دائماً من اختيار الحساب الصحيح في MetaMask قبل إرسال أي معاملة.",
          ],
        },
        {
          id: "connecting-metamask",
          category: "wallet",
          title: "ربط وإدارة MetaMask",
          summary: "طريقة ربط المحفظة وتبديل الحسابات والتحقق من الشبكة.",
          steps: [
            "انقر على ربط المحفظة ثم اختر حساب MetaMask الخاص بك.",
            "إذا ظهر تنبيه شبكة غير صحيحة، انقر على تبديل الشبكة.",
            "عند تبديل الحساب داخل MetaMask تعود تلقائياً إلى الصفحة الرئيسية لتحديث صلاحياتك.",
          ],
          tips: [
            "لن يطلب منك التطبيق أبداً عبارة الاسترداد السرية أو المفتاح الخاص.",
          ],
        },
        {
          id: "student-registration",
          category: "onboarding",
          title: "تسجيل الطالب والتحقق من الهوية",
          summary: "إرسال الاسم الكامل والرقم الجامعي إلى عقد StudentRegistry.",
          steps: [
            "انتقل إلى صفحة تسجيل الطالب من الشريط العلوي أو القائمة.",
            "أدخل اسمك الكامل ورقمك الجامعي بدقة ثم راجع نافذة التأكيد.",
            "وافق على المعاملة في MetaMask لتصبح حالتك قيد المراجعة حتى يعتمدها المسؤول.",
          ],
          tips: [
            "تُحفظ بيانات الهوية المعتمدة على البلوكشين ولا يمكن تعديلها يدوياً لاحقاً.",
          ],
        },
        {
          id: "candidate-application",
          category: "voting",
          title: "التقدم كمرشح في الانتخابات",
          summary: "تقديم ملف الترشح وسيرة ذاتية PDF اختيارية قبل بدء التصويت.",
          steps: [
            "تأكد من أن حالة تسجيلك طالب معتمد.",
            "اختر تقديم طلب ترشح أو اضغط على الترشح داخل الانتخابات المفتوحة للترشح.",
            "أدخل اسم المرشح والبرنامج الانتخابي وأرفق ملف PDF اختيارياً.",
            "وقّع تفويض الرفع إن وجد ثم أرسل معاملة الترشح عبر MetaMask.",
          ],
          tips: [
            "يمكنك متابعة حالة قبول أو رفض طلباتك من الملف الشخصي ومركز الطالب.",
          ],
        },
        {
          id: "participating-election",
          category: "voting",
          title: "المشاركة والتصويت في الانتخابات",
          summary: "آلية الصوت الواحد الموثق لكل طالب معتمد.",
          steps: [
            "افتح أي انتخابات نشطة أو انتقل إلى غرفة التصويت.",
            "اختر المرشح المناسب وانقر على التصويت.",
            "راجع تفاصيل الانتخابات والمرشح في نافذة التأكيد ثم وافق عبر MetaMask.",
          ],
          tips: [
            "لا يمكن تعديل الصوت أو سحبه بعد تأكيد المعاملة على البلوكشين.",
          ],
        },
        {
          id: "confirming-transactions",
          category: "wallet",
          title: "متابعة تأكيد المعاملات على البلوكشين",
          summary: "شرح مراحل التوقيع والانتظار والتأكيد النهائي.",
          steps: [
            "بانتظار التوقيع: نافذة MetaMask تنتظر موافقتك.",
            "قيد التأكيد: تم بث المعاملة وتنتظر إدراجها في الكتلة.",
            "تم التأكيد: تم تسجيل التجزئة وتحديث بيانات التطبيق تلقائياً.",
          ],
          tips: [
            "رفض الطلب من MetaMask يلغي الإجراء بأمان دون رسوم.",
          ],
        },
        {
          id: "understanding-results",
          category: "results",
          title: "فهم النتائج الرسمية والتدقيق",
          summary: "كيف تُحسب الأصوات مباشرة من حالة العقد الذكي وسجلاته.",
          steps: [
            "افتح صفحة النتائج الرسمية أو تفاصيل أي انتخابات.",
            "تُقرأ أصوات كل مرشح مباشرة من العقد الذكي Voting.",
            "تصفح صفحة النشاط لمراجعة كل معاملة برقم الكتلة وتجزئة العملية.",
          ],
          tips: [
            "لا يمكن تعديل الأرقام خارج السلسلة إطلاقاً.",
          ],
        },
        {
          id: "common-errors",
          category: "troubleshooting",
          title: "حل أخطاء المحفظة والشبكة الشائعة",
          summary: "إرشادات سريعة عند رفض معاملة أو ظهور خطأ في الشبكة.",
          steps: [
            "شبكة غير صحيحة: استخدم زر تبديل الشبكة في التنبيه أو الإعدادات.",
            "رصيد غير كافٍ للغاز: تأكد من توفر رصيد تجريبي (ETH) في حسابك.",
            "مسموح فقط للطلاب المعتمدين: انتظر اعتماد تسجيلك من الإدارة.",
          ],
          tips: [
            "عند إعادة تشغيل شبكة محلية مثل Ganache أو Hardhat، قم بإعادة تعيين نشاط الحساب في إعدادات MetaMask المتقدمة.",
          ],
        },
      ],
    },
    confirm: {
      reviewTransactionTitle: "تأكيد العملية على البلوكشين",
      walletLabel: "المحفظة المتصلة",
      actionLabel: "الإجراء",
      targetElectionLabel: "الانتخابات",
      targetCandidateLabel: "المرشح",
      blockchainNotice: "يرسل هذا الإجراء معاملة حقيقية إلى العقد الذكي عبر MetaMask ولا يمكن التراجع عنه بعد التأكيد.",
      proceedButton: "المتابعة إلى MetaMask",
      processingButton: "بانتظار المحفظة...",
    },
    onboarding: {
      badge: "دليل الطالب السريع",
      welcomeTitle: "كيف يعمل VoteChain",
      registeredNote: "الرقم الجامعي المسجل",
      steps: [
        {
          title: "1. بانتظار اعتماد الإدارة",
          body: "تبقى حالة محفظتك قيد المراجعة حتى يتحقق المسؤول من رقمك الجامعي.",
        },
        {
          title: "2. الترشح أو الاستعداد",
          body: "بعد الاعتماد يمكنك الترشح في الانتخابات المفتوحة للترشح أو متابعة المواعيد في التقويم.",
        },
        {
          title: "3. صوّت عند فتح الاقتراع",
          body: "عند فتح التصويت أدلِ بصوت واحد موثق وتابع التأكيدات في مركز الإشعارات.",
        },
      ],
      openHelpCenter: "فتح مركز المساعدة الكامل",
      gotIt: "حسناً",
    },
  },
};
