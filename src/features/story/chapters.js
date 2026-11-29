// Every word here comes from vedantwalunj.vercel.app (snapshot: Nov 2026).
// The order is the story order: the tour drives through them 01 → 11.
export const LINKS = {
  github: 'https://github.com/vedant1317',
  linkedin: 'https://www.linkedin.com/in/vedantwalunj/',
  leetcode: 'https://leetcode.com/u/vedantvw/',
  letterboxd: 'https://letterboxd.com/vboiwatches/',
  spotify: 'https://open.spotify.com/user/mv0xvo926pxcwpvyos3k4rfh1',
  monkeytype: 'https://monkeytype.com/profile/vboitypes',
  email: 'vedantwalunj1317@gmail.com',
  classic: 'https://vedantwalunj.vercel.app',
}

export const CHAPTERS = [
  {
    id: 'hello',
    landmark: 'The Bus Stop',
    kicker: 'Mumbai · Open to opportunities',
    title: "Hi, I'm Vedant.",
    summary:
      'Software engineer at the intersection of backend systems, AI agents and cloud security. Currently Technical Intern @ ARCON and B.Tech IT @ KJ Somaiya. Hop in: this auto-rickshaw does a lap of everything I have built so far.',
    stats: [
      { value: '9.55', label: 'CGPA' },
      { value: '2', label: 'National hackathon finals' },
      { value: '0.931', label: 'ROC-AUC · MolecularGNN (BBBP)' },
      { value: '10', label: 'AI agents in NERVE' },
    ],
    links: [
      { label: 'GitHub', href: LINKS.github },
      { label: 'LinkedIn', href: LINKS.linkedin },
      { label: 'Email', href: `mailto:${LINKS.email}` },
    ],
  },
  {
    id: 'foundations',
    landmark: 'The Campus',
    kicker: 'Foundations · 2023 – 2027',
    title: 'KJ Somaiya College of Engineering',
    role: 'B.Tech in Information Technology, Honors in AI',
    summary:
      'Where the story starts: an IT degree with an AI honours track, and a habit of collecting certificates on the side.',
    stats: [
      { value: '9.55', label: 'CGPA' },
      { value: '85%', label: 'HSC · Ryan Intl., Sanpada (2023)' },
      { value: '97.33%', label: "SSC · St Mary's ICSE (2021)" },
    ],
    bullets: [
      'Data Structures in C++, Scaler Academy',
      'Secure & Sustainable Blockchain Development STTP, KJSCE × Euclid Labs',
    ],
  },
  {
    id: 'community',
    landmark: 'The Hackathon Arena',
    kicker: 'Community · KJSCE ACM · 2024 – Present',
    title: 'Treasurer, KJSCE ACM Student Chapter',
    role: 'Jun 2025 – Present · previously Operations Team Member (Jul 2024 – May 2025)',
    summary: 'Running hackathons, and winning a couple elsewhere.',
    bullets: [
      'Co-organized AfterMath, a 24-hour national-level hackathon with 1,150+ registrations.',
      'Organized Artemis, a frontend-only hackathon with 50+ participating teams.',
      'Managed budgeting, sponsorship coordination and execution for large-scale technical events.',
      "Delivered a seminar to 200+ students at “Beyond the Classroom”, ACM KJSCE's introductory event.",
      'Co-developed the ACM KJSCE council website: kjsce.acm.org.',
      '2nd place, KJSSE Gajshield HackX: national-level, 250+ participants.',
      'Finalist, Datathon 2026: national-level, 200+ participants.',
    ],
    links: [{ label: 'kjsce.acm.org', href: 'https://kjsce.acm.org' }],
  },
  {
    id: 'mahindra',
    landmark: 'The Workshop',
    kicker: 'Experience · Jun – Jul 2025',
    title: 'Software Development Intern, Mahindra Group',
    summary: 'First industry stint: backend APIs and workflow automation.',
    stats: [{ value: '−18%', label: 'Application load time' }],
    bullets: [
      'Developed RESTful APIs and automated internal workflows using Python and Flask.',
      'Optimized backend modules, cutting application load time by 18%.',
      'Collaborated with cross-functional teams on testing, deployment and Agile workflows.',
    ],
    tags: ['Python', 'Flask', 'REST APIs'],
  },
  {
    id: 'arcon',
    landmark: 'The Cloud Citadel',
    kicker: 'Experience · Jun 2026 – Present',
    title: 'Technical Intern, ARCON',
    summary:
      'DevOps team, on a cloud security initiative that automates CVE extraction and remediation across AWS services. My piece: a security-audit pipeline that reports to the CISO.',
    stats: [
      { value: '~300', label: 'S3 buckets audited' },
      { value: '90', label: 'IAM users audited' },
      { value: '20+', label: 'AWS regions · 2 accounts' },
      { value: '18,250', label: 'CloudTrail event names catalogued' },
    ],
    bullets: [
      'Built a Python/boto3 security-audit pipeline covering 2 AWS accounts (UAT and production) across 20+ regions and 7 domains: IAM, CloudTrail, network, S3, EC2, Elastic IP and compliance.',
      'Engineered snapshot-diff auditing of ~300 S3 buckets and 90 IAM users, classifying IAM and network-security events: root usage, MFA changes, AdministratorAccess grants and Elastic IP lifecycle.',
      'Automated prioritized, review-ready findings reports per environment, mapped to a monitoring-priority matrix.',
      'Catalogued 18,250 CloudTrail event names across 424 AWS services.',
    ],
    tags: ['Python', 'boto3', 'AWS', 'CloudTrail', 'IAM', 'S3', 'EC2'],
  },
  {
    id: 'nerve',
    landmark: 'The Neural Tower',
    kicker: 'Project 01 · Autonomous Outreach Engine',
    title: 'NERVE',
    summary:
      'An agentic AI sales platform that automates lead enrichment, intent scoring, outreach strategy, content generation and follow-ups.',
    stats: [
      { value: '10', label: 'Orchestrated agents' },
      { value: '5', label: 'Pipeline stages automated' },
    ],
    bullets: [
      'Built a 10-agent TypeScript backend (Mastra, Hono) automating 5 pipeline stages: lead enrichment, intent scoring, outreach, content generation and follow-ups.',
      'Real-time React dashboard with SSE streaming, pipeline visualization and campaign tracking.',
      'An evaluation harness (golden-dataset regression, grounding checks, LLM-as-judge) that catches malformed outreach before it is sent.',
    ],
    tags: ['Groq Llama 3.3', 'Mastra', 'Hono', 'MongoDB', 'React', 'SSE'],
    links: [{ label: 'GitHub', href: LINKS.github }],
  },
  {
    id: 'pathfinder',
    landmark: 'The Lighthouse',
    kicker: 'Project 02 · Career Guidance Platform',
    title: 'PathFinder',
    summary:
      'A career guidance platform with authenticated workflows, role-based admin access, personalized assessments, session booking and payment flows.',
    bullets: [
      'Multilingual AI chatbot with i18next localization.',
      'Email automation and cron-driven reminders.',
      'Chart.js analytics for admins.',
    ],
    tags: ['React', 'Express.js', 'PostgreSQL', 'JWT', 'OpenAI API'],
    links: [{ label: 'GitHub', href: LINKS.github }],
  },
  {
    id: 'pitlane',
    landmark: 'The Pit Lane',
    kicker: 'Project 03 · DB Benchmarking Tool',
    title: 'PitLane',
    summary:
      'Database benchmarking for evidence-driven selection across PostgreSQL, MongoDB and DynamoDB Local. The three cars on the track are the three databases.',
    stats: [
      { value: '3', label: 'Databases raced' },
      { value: '5', label: 'Workload scenarios' },
      { value: '48', label: 'Concurrent workers, max' },
    ],
    bullets: [
      'Concurrent workload runner benchmarking PostgreSQL, MongoDB and DynamoDB Local with p50/p95/p99 latency, throughput and Docker telemetry.',
      'CI regression gates that fail the build on a 15% p95 latency or 20% cost regression.',
      'FastAPI dashboard for cost-aware scoring, baseline comparison and CSV exports.',
    ],
    tags: ['Python', 'FastAPI', 'PostgreSQL', 'MongoDB', 'DynamoDB Local', 'Docker'],
    links: [{ label: 'GitHub', href: 'https://github.com/vedant1317/CC-Project' }],
  },
  {
    id: 'toolbox',
    landmark: 'The Bazaar',
    kicker: 'Toolbox · What I reach for',
    title: 'Six stalls, one toolbox',
    summary:
      'Every stall in the bazaar sells one part of the stack. Plus the receipts: DSA reps and a public shipping log.',
    groups: [
      { name: 'Languages', items: ['C', 'C++', 'Python', 'Java', 'JavaScript', 'TypeScript'] },
      { name: 'Web', items: ['React', 'Node.js', 'Express.js', 'Flask', 'Hono', 'REST APIs', 'SSE'] },
      { name: 'Databases', items: ['MongoDB', 'PostgreSQL', 'MySQL', 'DynamoDB'] },
      { name: 'AI & Agents', items: ['Mastra', 'Groq', 'OpenAI API', 'LLM orchestration', 'GNNs'] },
      { name: 'Cloud & DevOps', items: ['AWS', 'boto3', 'CloudTrail', 'IAM', 'Docker', 'CI/CD'] },
      { name: 'Tools', items: ['Git', 'GitHub', 'FastAPI', 'Vercel'] },
    ],
    stats: [
      { value: '50', label: 'LeetCode problems (29 E · 21 M)' },
      { value: '8', label: 'Public GitHub repos' },
    ],
    links: [
      { label: 'LeetCode', href: LINKS.leetcode },
      { label: 'GitHub', href: LINKS.github },
      { label: 'MolecularGNN', href: 'https://github.com/vedant1317/MolecularGNN' },
      { label: 'VAPT-Project', href: 'https://github.com/vedant1317/VAPT-Project' },
      { label: 'MonsterDex', href: 'https://github.com/vedant1317/MonsterDex' },
    ],
  },
  {
    id: 'afterhours',
    landmark: 'The Drive-in',
    kicker: 'After hours · Not everything is a deliverable',
    title: 'Films, tracks and fast fingers',
    summary:
      'The drive-in screen is the film diary, the radio mast is on repeat, and the giant keycap is the typing PB.',
    stats: [
      { value: '105', label: 'Films logged on Letterboxd' },
      { value: '3.65★', label: 'Average rating' },
      { value: '79', label: 'WPM personal best · 99% acc' },
      { value: '163', label: 'Typing tests completed' },
    ],
    links: [
      { label: 'Letterboxd', href: LINKS.letterboxd },
      { label: 'Spotify', href: LINKS.spotify },
      { label: 'Monkeytype', href: LINKS.monkeytype },
    ],
    note: 'Numbers are a snapshot from the live portfolio.',
  },
  {
    id: 'contact',
    landmark: 'The Post Box',
    kicker: "Last stop · Let's build",
    title: 'Something real.',
    summary:
      'Opportunities, collaborations, or a conversation about backend systems and AI agents: drop a letter in the box, or pull up a stool. Filter coffee or matcha, your call.',
    links: [
      { label: LINKS.email, href: `mailto:${LINKS.email}` },
      { label: 'LinkedIn', href: LINKS.linkedin },
      { label: 'GitHub', href: LINKS.github },
      { label: 'Classic portfolio', href: LINKS.classic },
    ],
  },
]

export const chapterIndex = (id) => CHAPTERS.findIndex((c) => c.id === id)
