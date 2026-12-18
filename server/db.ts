import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { hashPassword } from './auth';
import { chunkText } from '../src/lib/placementEngine';
import type {
  CompanyProfile,
  DatabaseState,
  KnowledgeDocumentRecord,
  KnowledgeChunkRecord,
} from './types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'placementiq.json');

function buildSeedCompanies(now: string): CompanyProfile[] {
  const list: Array<Omit<CompanyProfile, 'id' | 'updatedAt'>> = [
    {
      name: 'Google',
      sector: 'Cloud, Search & AI Platforms',
      overview: 'Evaluates strong algorithmic problem-solving, clean code structure, systems scalability, and structured behavioral alignment.',
      commonRoles: ['Software Engineer (University Grad)', 'STEP / SWE Intern', 'Site Reliability Engineer'],
      requiredTechnicalSkills: ['Data Structures', 'Algorithms', 'Python', 'C++', 'Java', 'Distributed Systems', 'Testing'],
      csFundamentals: ['Operating Systems', 'Computer Networks', 'DBMS', 'Concurrency & Locking'],
      dsaTopics: ['Graphs & Shortest Paths', 'Dynamic Programming', 'Trees & Tries', 'Sliding Window', 'Intervals'],
      aptitudeTopics: ['Algorithmic Complexity Analysis', 'Probability & Combinatorics', 'Edge-Case Estimation'],
      behavioralFocus: ['Ownership under ambiguity', 'Cross-team collaboration', 'Handling technical disagreements'],
      practiceQuestions: [
        {
          question: 'Design an in-memory autocomplete prefix engine that supports top-k frequency queries under updates.',
          topic: 'Tries & Heaps',
          difficulty: 'Intermediate',
          sourceLabel: 'AI Practice Sample',
        },
        {
          question: 'Given a directed dependency graph of build targets, determine a valid compilation order or detect cycles.',
          topic: 'Topological Sort / Graphs',
          difficulty: 'Intermediate',
          sourceLabel: 'Curated Topic Prompt',
        },
      ],
      preparationRoadmap: ['Master graph & DP patterns', 'Write bug-free code without IDE autocomplete', 'Practice 2 timed 45-min coding rounds weekly'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
    },
    {
      name: 'Microsoft',
      sector: 'Enterprise Cloud, Productivity & Developer Tools',
      overview: 'Focuses on solid OOP design, data structures, debugging clarity, system maintainability, and growth-mindset collaboration.',
      commonRoles: ['Software Engineer', 'Explore / SWE Intern', 'Cloud Solutions Engineer'],
      requiredTechnicalSkills: ['C++', 'Java', 'C#', 'Python', 'OOP', 'REST APIs', 'SQL', 'Azure'],
      csFundamentals: ['OS Memory Management', 'DBMS Indexing', 'OOP Design Patterns', 'Networking Basics'],
      dsaTopics: ['Binary Trees & BST', 'Linked Lists', 'Two Pointers', 'Backtracking', 'BFS / DFS'],
      aptitudeTopics: ['Logical Deduction', 'Code Output Tracing', 'Complexity Trade-offs'],
      behavioralFocus: ['Customer empathy', 'Learning from past failures', 'Mentorship & teamwork'],
      practiceQuestions: [
        {
          question: 'Implement a thread-safe LRU cache with O(1) lookup and eviction.',
          topic: 'Hash Map + Doubly Linked List',
          difficulty: 'Intermediate',
          sourceLabel: 'Curated Topic Prompt',
        },
        {
          question: 'Design class hierarchies for a multi-tenant notification delivery service.',
          topic: 'Object-Oriented Design',
          difficulty: 'Intermediate',
          sourceLabel: 'AI Practice Sample',
        },
      ],
      preparationRoadmap: ['Revise tree traversals and pointer manipulation', 'Practice low-level OOP design', 'Prepare 3 STAR project stories'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
    },
    {
      name: 'Amazon',
      sector: 'E-Commerce, Logistics & AWS Cloud',
      overview: 'Balances algorithmic coding efficiency with scalable service architecture and Leadership Principles behavioral evaluation.',
      commonRoles: ['SDE I (New Grad)', 'Cloud Support Associate', 'Data Engineer'],
      requiredTechnicalSkills: ['Java', 'Python', 'AWS', 'Distributed Systems', 'SQL', 'REST APIs', 'Docker'],
      csFundamentals: ['DBMS Transactions & ACID', 'OS Threads & Deadlocks', 'Caching & Load Balancing'],
      dsaTopics: ['Heaps & Priority Queues', 'Monotonic Stack', 'Trees', 'Graph Traversals', 'Greedy'],
      aptitudeTopics: ['Work Simulation Scenarios', 'Debugging Assessment', 'Time-Space Trade-offs'],
      behavioralFocus: ['Customer Obsession', 'Bias for Action', 'Dive Deep', 'Ownership'],
      practiceQuestions: [
        {
          question: 'Find the minimum number of delivery hubs needed to cover weighted routes within a time threshold.',
          topic: 'Graphs / Shortest Path',
          difficulty: 'Advanced',
          sourceLabel: 'AI Practice Sample',
        },
        {
          question: 'Tell me about a time you resolved a production or project bug under a tight deadline.',
          topic: 'Dive Deep (STAR)',
          difficulty: 'Beginner',
          sourceLabel: 'Curated Topic Prompt',
        },
      ],
      preparationRoadmap: ['Map 6 project experiences to Leadership Principles', 'Focus on Heap, Graph, and Sliding Window problems', 'Review REST API scaling basics'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
    },
    {
      name: 'Accenture',
      sector: 'IT Consulting & Enterprise Digital Transformation',
      overview: 'Tests cognitive aptitude, pseudocode debugging, core programming fundamentals, and communication clarity in client contexts.',
      commonRoles: ['Associate Software Engineer', 'Application Development Associate', 'Cloud Analyst'],
      requiredTechnicalSkills: ['Java', 'Python', 'SQL', 'HTML/CSS', 'JavaScript', 'Cloud Basics', 'Git'],
      csFundamentals: ['DBMS Joins & Normalization', 'OOP Concepts', 'SDLC & Agile'],
      dsaTopics: ['Arrays & Strings', 'Hashing', 'Sorting & Searching', 'Basic Recursion'],
      aptitudeTopics: ['Quantitative Aptitude', 'Abstract & Critical Reasoning', 'Pseudocode Tracing', 'Verbal Communication'],
      behavioralFocus: ['Adaptability to client stacks', 'Team communication', 'Structured problem articulation'],
      practiceQuestions: [
        {
          question: 'Explain the difference between INNER JOIN and LEFT JOIN with an employee-department example.',
          topic: 'SQL & DBMS',
          difficulty: 'Beginner',
          sourceLabel: 'Curated Topic Prompt',
        },
        {
          question: 'Write a function to group anagrams from a list of strings in linear average time.',
          topic: 'Strings & Hashing',
          difficulty: 'Beginner',
          sourceLabel: 'AI Practice Sample',
        },
      ],
      preparationRoadmap: ['Practice timed aptitude & pseudocode sets', 'Strengthen SQL queries and string problems', 'Prepare concise 90-second project walkthroughs'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
    },
    {
      name: 'TCS',
      sector: 'Global IT Services & Enterprise Engineering',
      overview: 'Assesses foundational numerical/verbal aptitude, clean coding in one core language, DBMS, and academic project comprehension.',
      commonRoles: ['Assistant System Engineer (Ninja)', 'Systems Engineer (Digital / Prime)'],
      requiredTechnicalSkills: ['C', 'C++', 'Java', 'Python', 'SQL', 'DBMS', 'OOP'],
      csFundamentals: ['DBMS Normalization', 'OS Process States', 'Computer Networks OSI Layers', 'OOP'],
      dsaTopics: ['Arrays & Matrices', 'Number Theory', 'Strings', 'Basic Stacks & Queues'],
      aptitudeTopics: ['Percentages, Ratios & Permutations', 'Logical Sequences', 'Reading Comprehension'],
      behavioralFocus: ['Willingness to learn enterprise stacks', 'Reliability & teamwork', 'Academic project depth'],
      practiceQuestions: [
        {
          question: 'Given an integer array, rotate elements to the right by k steps in O(1) extra space.',
          topic: 'Arrays',
          difficulty: 'Beginner',
          sourceLabel: 'Curated Topic Prompt',
        },
        {
          question: 'What are ACID properties in a relational database and why is isolation important?',
          topic: 'DBMS',
          difficulty: 'Beginner',
          sourceLabel: 'Curated Topic Prompt',
        },
      ],
      preparationRoadmap: ['Daily 30-min quantitative aptitude drills', 'Master array/string edge cases', 'Review end-to-end architecture of final-year project'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
    },
    {
      name: 'Infosys',
      sector: 'Digital Services & Consulting',
      overview: 'Evaluates logical reasoning, database fundamentals, OOP clarity, and progressive problem solving for specialist and core tracks.',
      commonRoles: ['Systems Engineer', 'Specialist Programmer', 'Digital Specialist Engineer'],
      requiredTechnicalSkills: ['Python', 'Java', 'SQL', 'DBMS', 'OOP', 'REST APIs'],
      csFundamentals: ['DBMS Keys & Joins', 'OOP Polymorphism & Inheritance', 'SDLC Testing'],
      dsaTopics: ['Greedy Algorithms', 'Dynamic Programming Basics', 'Strings', 'Hashing'],
      aptitudeTopics: ['Data Interpretation', 'Puzzles & Syllogisms', 'Verbal Ability'],
      behavioralFocus: ['Continuous learning', 'Ownership of deliverables', 'Clear technical explanation'],
      practiceQuestions: [
        {
          question: 'Find the maximum sum of a contiguous subarray using Kadane’s algorithm and explain edge cases.',
          topic: 'Dynamic Programming / Arrays',
          difficulty: 'Beginner',
          sourceLabel: 'Curated Topic Prompt',
        },
      ],
      preparationRoadmap: ['Solve 25 array/greedy problems', 'Revise SQL window functions and joins', 'Practice explaining OOP principles with code examples'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
    },
    {
      name: 'Wipro',
      sector: 'Technology Consulting & Infrastructure Services',
      overview: 'Focuses on analytical aptitude, essay/written clarity, core programming syntax, and foundational CS subjects.',
      commonRoles: ['Project Engineer', 'Turbo Hiring Developer'],
      requiredTechnicalSkills: ['Java', 'Python', 'C++', 'SQL', 'Linux', 'Git'],
      csFundamentals: ['OS Scheduling', 'Networking Protocols (TCP/UDP)', 'OOP Basics'],
      dsaTopics: ['Arrays', 'Strings', 'Sorting', 'Linked Lists'],
      aptitudeTopics: ['Quantitative Math', 'Logical Reasoning', 'Written Communication'],
      behavioralFocus: ['Team collaboration', 'Time management', 'Troubleshooting mindset'],
      practiceQuestions: [
        {
          question: 'Compare TCP and UDP with real-world application examples.',
          topic: 'Computer Networks',
          difficulty: 'Beginner',
          sourceLabel: 'Curated Topic Prompt',
        },
      ],
      preparationRoadmap: ['Drill aptitude speed', 'Write clean input/output code in Python or Java', 'Review OS and CN basics'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
    },
    {
      name: 'Cognizant',
      sector: 'Enterprise Software & Digital Operations',
      overview: 'Assesses SQL proficiency, Java/Python fundamentals, debugging skills, and structured problem-solving.',
      commonRoles: ['Programmer Analyst Trainee (GenC)', 'GenC Next / Pro Developer'],
      requiredTechnicalSkills: ['Java', 'Python', 'SQL', 'Spring Boot', 'React', 'REST APIs'],
      csFundamentals: ['DBMS & SQL Queries', 'Exception Handling', 'Web Architecture (HTTP)'],
      dsaTopics: ['Strings', 'HashMaps', 'Sorting', 'Basic Trees'],
      aptitudeTopics: ['Numerical & Analytical Reasoning', 'Automata Fix / Code Debugging'],
      behavioralFocus: ['Client communication', 'Collaboration', 'Adaptability'],
      practiceQuestions: [
        {
          question: 'Write a SQL query to find the second highest salary in each department.',
          topic: 'SQL / Window Functions',
          difficulty: 'Intermediate',
          sourceLabel: 'Curated Topic Prompt',
        },
      ],
      preparationRoadmap: ['Practice SQL aggregation and subqueries', 'Build one CRUD API project', 'Review debugging scenarios'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
    },
    {
      name: 'Capgemini',
      sector: 'Cloud, Engineering & Business Consulting',
      overview: 'Evaluates pseudocode reasoning, English communication, game-based cognitive aptitude, and technical fundamentals.',
      commonRoles: ['Analyst / Software Engineer', 'Senior Analyst (Exceller)'],
      requiredTechnicalSkills: ['Java', 'Python', 'SQL', 'Cloud Basics', 'Git', 'Testing'],
      csFundamentals: ['OOP', 'DBMS', 'Software Testing Basics', 'Networks'],
      dsaTopics: ['Arrays', 'Strings', 'Bit Manipulation Basics', 'Recursion'],
      aptitudeTopics: ['Pseudocode Flowcharts', 'Cognitive Pattern Matching', 'Spoken/Written English'],
      behavioralFocus: ['Cross-functional teamwork', 'Structured communication', 'Quality focus'],
      practiceQuestions: [
        {
          question: 'Trace a recursive function and state both its time complexity and call-stack space complexity.',
          topic: 'Recursion & Complexity',
          difficulty: 'Beginner',
          sourceLabel: 'AI Practice Sample',
        },
      ],
      preparationRoadmap: ['Practice pseudocode tracing without running code', 'Strengthen OOP & SQL fundamentals', 'Review testing terminology'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
    },
    {
      name: 'Deloitte',
      sector: 'Technology Advisory, Cloud & Analytics',
      overview: 'Blends technical literacy (Python, SQL, Cloud, Data) with structured case-study reasoning and client communication.',
      commonRoles: ['Analyst — Technology & Transformation', 'Software & Cloud Engineering Analyst', 'Data Analyst'],
      requiredTechnicalSkills: ['Python', 'SQL', 'Data Analytics', 'Cloud Basics', 'REST APIs', 'Excel/BI'],
      csFundamentals: ['DBMS Data Modeling', 'API Integration', 'Cloud Architecture Fundamentals'],
      dsaTopics: ['Arrays', 'Dictionaries/HashMaps', 'Data Transformation Logic'],
      aptitudeTopics: ['Business Case Reasoning', 'Data Interpretation', 'Situational Judgment'],
      behavioralFocus: ['Executive communication', 'Structured storytelling', 'Stakeholder alignment'],
      practiceQuestions: [
        {
          question: 'A retail client reports slow dashboard queries during peak hours. How would you diagnose database vs API bottlenecks?',
          topic: 'System Diagnostics & Case Study',
          difficulty: 'Intermediate',
          sourceLabel: 'AI Practice Sample',
        },
      ],
      preparationRoadmap: ['Practice SQL analytics & Python data manipulation', 'Prepare structured case-study explanations', 'Quantify project outcomes clearly'],
      criteriaNote: 'Practice guidance only — not official hiring criteria or confidential historical questions.',
    },
  ];

  return list.map((c, idx) => ({
    ...c,
    id: `comp-${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${idx + 1}`,
    updatedAt: now,
  }));
}

function buildSeedKnowledgeBase(now: string): {
  docs: KnowledgeDocumentRecord[];
  chunks: KnowledgeChunkRecord[];
} {
  const rawDocs: Array<{ title: string; category: string; fileName: string; rawText: string }> = [
    {
      title: 'Data Structures & Algorithms Core Patterns',
      category: 'DSA',
      fileName: 'dsa_patterns_guide.md',
      rawText: `Sliding Window Pattern: Use two pointers (left and right) to maintain a dynamic subarray or substring window in O(n) time when monotonicity holds. Ideal for longest substring without repeating characters, minimum window substring, and fixed/variable subarray sums.

Two Pointers & Fast-Slow Pointers: Sorted array pair sums run in O(n) time and O(1) space. Cycle detection in linked lists uses Floyd's tortoise and hare algorithm where fast moves two steps and slow moves one step.

Trees and Graphs: Breadth-First Search (BFS) guarantees shortest path in unweighted graphs using a queue. Depth-First Search (DFS) uses recursion or an explicit stack for topological sorting, cycle detection, and connected components. Dijkstra's algorithm finds shortest paths in non-negative weighted graphs in O((V + E) log V) using a min-heap.

Dynamic Programming: Identify overlapping subproblems and optimal substructure. Define clear state transitions (1D/2D DP), base cases, and optimize space from O(n*m) to O(m) when rows depend only on the previous row.`,
    },
    {
      title: 'DBMS Normalization, Indexing & Transactions',
      category: 'DBMS',
      fileName: 'dbms_interview_notes.md',
      rawText: `ACID Properties: Atomicity ensures all-or-nothing execution via undo/redo logs. Consistency preserves schema constraints and invariants. Isolation prevents concurrent transaction anomalies (dirty read, non-repeatable read, phantom read) through isolation levels (Read Committed, Repeatable Read, Serializable) and MVCC. Durability guarantees committed changes survive crashes using Write-Ahead Logging (WAL).

Normalization: 1NF removes repeating groups and enforces atomic values. 2NF removes partial dependencies on composite primary keys. 3NF eliminates transitive dependencies (non-key attributes depending on other non-key attributes). BCNF ensures every determinant is a candidate key.

Indexing: B+ Trees keep sorted keys in leaf nodes linked sequentially, supporting fast range scans and O(log n) point lookups. Composite indexes follow the leftmost prefix rule. Avoid over-indexing write-heavy tables because every INSERT/UPDATE/DELETE updates associated index trees.`,
    },
    {
      title: 'Operating Systems Concurrency, Scheduling & Memory',
      category: 'Operating Systems',
      fileName: 'os_fundamentals.md',
      rawText: `Process vs Thread: Processes have isolated virtual address spaces and higher context-switch overhead. Threads share heap, code, and open file descriptors within the same process while maintaining separate registers and call stacks.

Deadlocks: Coffman's four necessary conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. Prevent deadlocks by enforcing global lock ordering (breaking circular wait) or using try-lock timeouts.

Virtual Memory & Paging: Virtual addresses translate to physical frames via page tables and the Translation Lookaside Buffer (TLB). A page fault occurs when a referenced page is not in RAM, triggering OS page replacement (LRU, Clock) from swap storage. Thrashing happens when excessive page faults keep the CPU busy swapping instead of executing instructions.`,
    },
    {
      title: 'Computer Networks HTTP, TCP & TLS',
      category: 'Computer Networks',
      fileName: 'cn_networking_notes.md',
      rawText: `TCP vs UDP: TCP is connection-oriented (3-way handshake: SYN, SYN-ACK, ACK), provides reliable ordered byte streams, flow control (sliding window), and congestion control (slow start, congestion avoidance). UDP is connectionless with minimal header overhead, suited for real-time voice, video streaming, and DNS lookups.

HTTP/HTTPS & TLS: HTTPS wraps HTTP over TLS. Modern TLS 1.3 completes asymmetric key verification and Diffie-Hellman key exchange in 1-RTT before encrypting application payloads with symmetric session keys.

DNS & Load Balancing: DNS resolves domain names through recursive resolvers, root servers, TLD servers, and authoritative nameservers. Reverse proxies and L7 load balancers distribute HTTP traffic across backend instances, terminate TLS, and perform health checks.`,
    },
    {
      title: 'Object-Oriented Design & Backend Architecture',
      category: 'OOP & System Design',
      fileName: 'oop_backend_architecture.md',
      rawText: `OOP Pillars & SOLID: Encapsulation hides internal state behind controlled interfaces. Polymorphism enables interchangeable implementations through shared contracts. SOLID principles—Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion—keep modular services testable and extensible.

REST API Design: Use resource-oriented nouns, idempotent PUT/DELETE semantics, proper status codes (200, 201, 400, 401, 403, 404, 409, 422, 429, 500), cursor pagination for large lists, and Pydantic/Zod schema validation at boundaries.`,
    },
    {
      title: 'Behavioral & HR Interview STAR Guide',
      category: 'HR & Behavioral',
      fileName: 'hr_star_guide.md',
      rawText: `STAR Framework: Structure behavioral answers into Situation (concise context, 15%), Task (your specific responsibility, 15%), Action (concrete technical or collaboration steps you personally executed, 50%), and Result (measurable impact or honest lesson learned, 20%).

Common Campus Questions: Prepare authentic examples for handling conflicting deadlines, resolving a team disagreement objectively, debugging a difficult failure, and learning an unfamiliar stack rapidly.`,
    },
  ];

  const docs: KnowledgeDocumentRecord[] = [];
  const chunks: KnowledgeChunkRecord[] = [];

  rawDocs.forEach((d, idx) => {
    const docId = `kdoc-seed-${idx + 1}`;
    docs.push({
      id: docId,
      userId: 'user-admin-demo',
      title: d.title,
      category: d.category,
      fileName: d.fileName,
      isShared: true,
      rawText: d.rawText,
      createdAt: now,
    });
    const parts = chunkText(d.rawText, 550, 80);
    parts.forEach((text, cIdx) => {
      chunks.push({
        id: `kchunk-seed-${idx + 1}-${cIdx + 1}`,
        documentId: docId,
        documentTitle: d.title,
        category: d.category,
        chunkIndex: cIdx,
        text,
      });
    });
  });

  return { docs, chunks };
}

function createInitialDatabase(): DatabaseState {
  const now = new Date().toISOString();
  const demoStudentId = 'user-student-demo';
  const demoAdminId = 'user-admin-demo';
  const companies = buildSeedCompanies(now);
  const kb = buildSeedKnowledgeBase(now);

  const sampleResumeText = `AARAV SHARMA
aarav.sharma@demo.edu | +91 98765 43210 | Bengaluru, India

EDUCATION
B.Tech in Computer Science and Engineering — National Institute of Technology (2022 – 2026) | CGPA: 8.64 / 10

TECHNICAL SKILLS
Programming Languages: Python, TypeScript, JavaScript, SQL, C++
Frameworks & Libraries: FastAPI, React, Tailwind CSS, Express, SQLAlchemy, LangChain
Databases & Tools: PostgreSQL, Redis, Git, GitHub, Linux, REST APIs

INTERNSHIP EXPERIENCE
Software Engineering Intern — FinStack Systems (May 2025 – July 2025)
- Built REST API endpoints in FastAPI and PostgreSQL for transaction ledger reconciliation.
- Reduced report export latency by 32% by adding composite database indexes and pagination.

PROJECTS
Campus Career Copilot — Python, FastAPI, React, PostgreSQL
- Implemented resume text extraction and semantic similarity matching for student job preparation.
Real-Time Transit Tracker — TypeScript, React, Node.js
- Built live route schedule viewer serving 400+ daily campus commuters during testing.

CERTIFICATIONS & ACHIEVEMENTS
- AWS Cloud Practitioner Essentials (2025)
- Finalist, Smart Campus Hackathon 2025 (Top 5 of 120 teams)`;

  const demoResumeId = 'resume-demo-1';
  const demoJob1Id = 'job-demo-1';
  const demoJob2Id = 'job-demo-2';
  const demoJob3Id = 'job-demo-3';

  return {
    users: [
      {
        id: demoStudentId,
        email: 'aarav.sharma@demo.edu',
        passwordHash: hashPassword('DemoStudent@2026'),
        fullName: 'Aarav Sharma',
        role: 'student',
        isDemo: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: demoAdminId,
        email: 'admin.cell@demo.edu',
        passwordHash: hashPassword('DemoAdmin@2026'),
        fullName: 'Dr. Meera Nair',
        role: 'admin',
        isDemo: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'user-cohort-2',
        email: 'priya.menon@demo.edu',
        passwordHash: hashPassword('CohortDemo@2026'),
        fullName: 'Priya Menon',
        role: 'student',
        isDemo: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'user-cohort-3',
        email: 'rohan.kapoor@demo.edu',
        passwordHash: hashPassword('CohortDemo@2026'),
        fullName: 'Rohan Kapoor',
        role: 'student',
        isDemo: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'user-cohort-4',
        email: 'ananya.iyer@demo.edu',
        passwordHash: hashPassword('CohortDemo@2026'),
        fullName: 'Ananya Iyer',
        role: 'student',
        isDemo: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    studentProfiles: [
      {
        userId: demoStudentId,
        fullName: 'Aarav Sharma',
        email: 'aarav.sharma@demo.edu',
        college: 'National Institute of Technology',
        department: 'Computer Science & Engineering',
        graduationYear: 2026,
        cgpa: 8.64,
        technicalSkills: ['Python', 'TypeScript', 'FastAPI', 'React', 'PostgreSQL', 'SQL', 'REST APIs', 'Git', 'Redis', 'Data Structures', 'Algorithms', 'DBMS'],
        programmingLanguages: ['Python', 'TypeScript', 'JavaScript', 'SQL', 'C++'],
        frameworks: ['FastAPI', 'React', 'Tailwind CSS', 'Express', 'SQLAlchemy', 'LangChain'],
        certifications: ['AWS Cloud Practitioner Essentials (2025)'],
        projects: [
          {
            title: 'Campus Career Copilot',
            summary: 'Resume parsing and job skill matching service built with FastAPI and PostgreSQL.',
            techStack: ['Python', 'FastAPI', 'React', 'PostgreSQL'],
          },
          {
            title: 'Real-Time Transit Tracker',
            summary: 'Live route schedule dashboard supporting 400+ daily campus users.',
            techStack: ['TypeScript', 'React', 'Node.js'],
          },
        ],
        internships: [
          {
            role: 'Software Engineering Intern',
            company: 'FinStack Systems',
            duration: 'May 2025 – Jul 2025',
            highlights: 'Built FastAPI + PostgreSQL ledger APIs and cut export latency by 32% with composite indexing.',
          },
        ],
        achievements: ['Finalist, Smart Campus Hackathon 2025 (Top 5 of 120 teams)'],
        preferredRoles: ['Backend Engineer', 'Python / AI Developer', 'Full-Stack Software Engineer'],
        targetCompanies: ['Google', 'Microsoft', 'Amazon', 'Deloitte'],
        dsaScore: 74,
        coreCsScore: 78,
        updatedAt: now,
      },
      {
        userId: 'user-cohort-2',
        fullName: 'Priya Menon',
        email: 'priya.menon@demo.edu',
        college: 'National Institute of Technology',
        department: 'Information Technology',
        graduationYear: 2026,
        cgpa: 9.05,
        technicalSkills: ['Java', 'Spring Boot', 'React', 'MySQL', 'Docker', 'AWS', 'Microservices'],
        programmingLanguages: ['Java', 'Python', 'SQL'],
        frameworks: ['Spring Boot', 'React'],
        certifications: ['Oracle Java SE 17 Developer'],
        projects: [{ title: 'Distributed Inventory Engine', summary: 'Event-driven inventory service.', techStack: ['Java', 'Spring Boot', 'Docker'] }],
        internships: [{ role: 'Backend Intern', company: 'CloudScale', duration: 'Summer 2025', highlights: 'Implemented JWT gateway.' }],
        achievements: ['Dean Merit List 2024'],
        preferredRoles: ['Software Development Engineer'],
        targetCompanies: ['Amazon', 'Microsoft', 'Accenture'],
        dsaScore: 84,
        coreCsScore: 82,
        updatedAt: now,
      },
      {
        userId: 'user-cohort-3',
        fullName: 'Rohan Kapoor',
        email: 'rohan.kapoor@demo.edu',
        college: 'National Institute of Technology',
        department: 'Electronics & Communication',
        graduationYear: 2026,
        cgpa: 7.92,
        technicalSkills: ['C++', 'Python', 'SQL', 'Linux', 'Git'],
        programmingLanguages: ['C++', 'Python', 'C'],
        frameworks: ['Flask'],
        certifications: [],
        projects: [{ title: 'IoT Telemetry Logger', summary: 'Serial sensor ingestion pipeline.', techStack: ['Python', 'SQL'] }],
        internships: [],
        achievements: [],
        preferredRoles: ['Systems Engineer', 'Associate Software Engineer'],
        targetCompanies: ['TCS', 'Infosys', 'Wipro', 'Capgemini'],
        dsaScore: 58,
        coreCsScore: 63,
        updatedAt: now,
      },
      {
        userId: 'user-cohort-4',
        fullName: 'Ananya Iyer',
        email: 'ananya.iyer@demo.edu',
        college: 'National Institute of Technology',
        department: 'Computer Science & Engineering',
        graduationYear: 2026,
        cgpa: 8.85,
        technicalSkills: ['Python', 'PyTorch', 'FastAPI', 'PostgreSQL', 'FAISS', 'Docker', 'RAG'],
        programmingLanguages: ['Python', 'SQL'],
        frameworks: ['FastAPI', 'PyTorch', 'LangChain'],
        certifications: ['DeepLearning.AI RAG Specialization'],
        projects: [{ title: 'Clinical Notes Retriever', summary: 'FAISS hybrid retrieval pipeline.', techStack: ['Python', 'FAISS', 'FastAPI'] }],
        internships: [{ role: 'ML Engineering Intern', company: 'MedTech Labs', duration: 'May 2025 – Jul 2025', highlights: 'Built document chunking pipeline.' }],
        achievements: ['Winner, Campus AI Challenge'],
        preferredRoles: ['AI Engineer', 'Data Engineer'],
        targetCompanies: ['Google', 'Deloitte', 'Cognizant'],
        dsaScore: 79,
        coreCsScore: 81,
        updatedAt: now,
      },
    ],
    resumes: [
      {
        id: demoResumeId,
        userId: demoStudentId,
        version: 1,
        fileName: 'Aarav_Sharma_SDE_Resume_v1.pdf',
        fileType: 'text',
        fileSizeBytes: sampleResumeText.length,
        rawText: sampleResumeText,
        extractedSummary: {
          email: 'aarav.sharma@demo.edu',
          phone: '+91 98765 43210',
          education: ['B.Tech in Computer Science and Engineering — National Institute of Technology (2022 – 2026) | CGPA: 8.64 / 10'],
          technicalSkills: ['Python', 'TypeScript', 'FastAPI', 'React', 'PostgreSQL', 'SQL', 'Redis', 'REST APIs', 'Git'],
          programmingLanguages: ['Python', 'TypeScript', 'JavaScript', 'SQL', 'C++'],
          frameworks: ['FastAPI', 'React', 'Tailwind CSS', 'Express', 'SQLAlchemy', 'LangChain'],
          projects: ['Campus Career Copilot — Python, FastAPI, React, PostgreSQL', 'Real-Time Transit Tracker — TypeScript, React, Node.js'],
          internships: ['Software Engineering Intern — FinStack Systems (May 2025 – July 2025)'],
          certifications: ['AWS Cloud Practitioner Essentials (2025)'],
          achievements: ['Finalist, Smart Campus Hackathon 2025 (Top 5 of 120 teams)'],
        },
        isActive: true,
        createdAt: now,
      },
    ],
    resumeAnalyses: [
      {
        id: 'ranalysis-demo-1',
        resumeId: demoResumeId,
        userId: demoStudentId,
        targetRole: 'Python Backend Engineer',
        estimatedAtsScore: 81,
        overallAssessment:
          'Strong foundational resume with clear academic credentials, relevant FastAPI/PostgreSQL internship impact, and clean section structure. Adding containerization (Docker), automated testing metrics, and stronger project quantification will raise compatibility for backend roles.',
        isDemoSeed: true,
        sectionScores: [
          { section: 'Structure & ATS Formatting', score: 88, feedback: 'Clear headings, reverse-chronological layout, and machine-readable bullet structure.' },
          { section: 'Technical Skill Coverage', score: 82, feedback: 'Strong Python, FastAPI, SQL, and React coverage; missing Docker and CI/CD keywords.' },
          { section: 'Work & Internship Impact', score: 84, feedback: 'Quantified 32% latency reduction in FinStack Systems internship stands out clearly.' },
          { section: 'Project Descriptions', score: 74, feedback: 'Project bullets describe features well but lack scale, latency, or test-coverage metrics.' },
          { section: 'Action Verbs & Clarity', score: 79, feedback: 'Good verbs ("Built", "Reduced"); replace passive phrasing in project descriptions.' },
        ],
        missingKeywords: ['Docker', 'CI/CD', 'Pytest', 'Unit Testing', 'Kubernetes', 'System Design'],
        weakBullets: [
          {
            original: 'Implemented resume text extraction and semantic similarity matching for student job preparation.',
            issue: 'Lacks measurable accuracy, throughput, or architectural detail.',
            improved: 'Engineered a FastAPI + FAISS semantic matching pipeline processing PDF/DOCX resumes in <600ms across 500+ indexed skill chunks.',
          },
          {
            original: 'Built REST API endpoints in FastAPI and PostgreSQL for transaction ledger reconciliation.',
            issue: 'Could specify endpoint scope, validation, or reliability impact.',
            improved: 'Designed 12 Pydantic-validated FastAPI endpoints backed by PostgreSQL transactions, reconciling 15,000+ daily ledger records with zero duplicate writes.',
          },
        ],
        actionVerbSuggestions: ['Architected', 'Engineered', 'Optimized', 'Automated', 'Instrumented', 'Benchmarked'],
        projectImprovements: [
          'Add test coverage or benchmark latency numbers to Campus Career Copilot.',
          'Include deployment tooling (Docker Compose or GitHub Actions) if used in your projects.',
        ],
        recommendations: [
          'Add a dedicated Testing & DevOps line under Technical Skills if you have hands-on experience with Pytest or Docker.',
          'Quantify Campus Career Copilot evaluation metrics (e.g., retrieval precision or response latency).',
        ],
        methodologyDisclaimer:
          'Estimated ATS compatibility assessment based on structural readability, keyword alignment, and quantified impact heuristics. It does not replicate proprietary commercial ATS algorithms.',
        createdAt: now,
      },
    ],
    companies,
    jobDescriptions: [
      {
        id: demoJob1Id,
        createdByUserId: demoAdminId,
        companyName: 'Amazon',
        roleTitle: 'Backend Python & AI Engineer (New Grad)',
        experienceRequired: '0–1 years / Internship experience',
        rawText:
          'Seeking a Backend Python & AI Engineer to build scalable FastAPI microservices, REST APIs, PostgreSQL data pipelines, and vector retrieval systems. Required: Python, SQL, FastAPI, REST APIs, Docker, Git, Data Structures. Preferred: AWS, CI/CD, Redis, Pytest, System Design.',
        structured: {
          requiredTechnicalSkills: ['Python', 'SQL', 'FastAPI', 'REST APIs', 'Docker', 'Git', 'Data Structures'],
          preferredTechnicalSkills: ['AWS', 'CI/CD', 'Redis', 'Pytest', 'System Design'],
          programmingLanguages: ['Python', 'SQL'],
          frameworks: ['FastAPI'],
          toolsAndTech: ['PostgreSQL', 'Docker', 'AWS', 'CI/CD', 'Redis', 'Git'],
          educationQualifications: ['B.Tech / B.E. in Computer Science or related field'],
          responsibilities: [
            'Design and maintain low-latency Python REST APIs',
            'Optimize relational database schemas and queries in PostgreSQL',
            'Containerize services with Docker and automate CI/CD pipelines',
          ],
          preferredCertifications: ['AWS Cloud Practitioner'],
        },
        isDemoSeed: true,
        createdAt: now,
      },
      {
        id: demoJob2Id,
        createdByUserId: demoAdminId,
        companyName: 'Microsoft',
        roleTitle: 'Full-Stack Software Engineer',
        experienceRequired: '0–2 years',
        rawText:
          'Build accessible TypeScript and React interfaces backed by scalable cloud APIs. Required: TypeScript, React, SQL, REST APIs, Git, Algorithms. Preferred: Docker, Azure, Automated Testing, CI/CD.',
        structured: {
          requiredTechnicalSkills: ['TypeScript', 'React', 'SQL', 'REST APIs', 'Git', 'Algorithms'],
          preferredTechnicalSkills: ['Docker', 'Azure', 'Unit Testing', 'CI/CD'],
          programmingLanguages: ['TypeScript', 'JavaScript', 'SQL'],
          frameworks: ['React'],
          toolsAndTech: ['Docker', 'Azure', 'Git', 'CI/CD'],
          educationQualifications: ['Bachelor degree in CS/IT or equivalent experience'],
          responsibilities: [
            'Build responsive React + TypeScript dashboards',
            'Collaborate on API contracts and database queries',
          ],
          preferredCertifications: [],
        },
        isDemoSeed: true,
        createdAt: now,
      },
      {
        id: demoJob3Id,
        createdByUserId: demoAdminId,
        companyName: 'Deloitte',
        roleTitle: 'Technology & Data Engineering Analyst',
        experienceRequired: 'Campus New Grad',
        rawText:
          'Join our Technology & Transformation practice to build enterprise Python ETL pipelines, SQL analytics models, and cloud-hosted APIs. Required: Python, SQL, DBMS, REST APIs, Communication. Preferred: AWS, Docker, PowerBI.',
        structured: {
          requiredTechnicalSkills: ['Python', 'SQL', 'DBMS', 'REST APIs'],
          preferredTechnicalSkills: ['AWS', 'Docker', 'PostgreSQL'],
          programmingLanguages: ['Python', 'SQL'],
          frameworks: ['FastAPI'],
          toolsAndTech: ['PostgreSQL', 'AWS', 'Docker'],
          educationQualifications: ['B.Tech / M.C.A. with 7.0+ CGPA'],
          responsibilities: ['Develop data pipelines and enterprise API integrations'],
          preferredCertifications: ['AWS Cloud Practitioner'],
        },
        isDemoSeed: true,
        createdAt: now,
      },
    ],
    jobMatches: [
      {
        id: 'jmatch-demo-1',
        userId: demoStudentId,
        resumeId: demoResumeId,
        jobId: demoJob1Id,
        companyName: 'Amazon',
        roleTitle: 'Backend Python & AI Engineer (New Grad)',
        overallMatchScore: 76,
        semanticSimilarityPct: 79,
        technicalSkillMatchPct: 75,
        experienceMatchPct: 82,
        educationMatchPct: 95,
        projectRelevancePct: 84,
        requiredSkillCoveragePct: 86,
        matchedSkills: ['Python', 'SQL', 'FastAPI', 'REST APIs', 'Git', 'Data Structures', 'Redis'],
        partiallyMatchedSkills: ['AWS'],
        missingSkills: ['Docker', 'CI/CD', 'Pytest', 'System Design'],
        additionalSkills: ['TypeScript', 'React', 'LangChain'],
        recommendations: [
          'Containerize Campus Career Copilot with a Dockerfile and docker-compose.yml to close the Docker gap.',
          'Add Pytest unit and integration tests for FastAPI endpoints and document coverage on your resume.',
          'Set up a basic GitHub Actions CI workflow to demonstrate automated linting and testing.',
        ],
        methodologyNote:
          'Combines semantic vector similarity across resume/JD sections with explicit required-and-preferred skill coverage. Cosine similarity measures textual alignment, not verified hiring probability.',
        isDemoSeed: true,
        createdAt: now,
      },
    ],
    skillGapPlans: [
      {
        id: 'sgap-demo-1',
        userId: demoStudentId,
        jobId: demoJob1Id,
        roleTitle: 'Backend Python & AI Engineer (New Grad)',
        stronglyMatched: ['Python', 'SQL', 'FastAPI', 'REST APIs', 'Git', 'Data Structures', 'Redis'],
        partiallyMatched: ['AWS'],
        missingSkills: ['Docker', 'CI/CD', 'Pytest', 'System Design'],
        additionalSkills: ['TypeScript', 'React', 'LangChain'],
        gapItems: [
          {
            skill: 'Docker',
            priority: 'High',
            whyItMatters: 'Required across almost all backend deployments to package Python runtimes and PostgreSQL consistently.',
            requiredProficiency: 'Working proficiency (multi-stage Dockerfiles & Compose)',
            learningTopics: ['Images vs Containers', 'Multi-stage Python builds', 'Docker Compose with PostgreSQL', 'Environment variables & volumes'],
            recommendedResources: ['Docker Official Getting Started Guide', 'FastAPI in Containers Documentation'],
            miniProject: 'Containerize a FastAPI + PostgreSQL app with a health-checked Docker Compose stack.',
            estimatedHours: 8,
          },
          {
            skill: 'Pytest',
            priority: 'High',
            whyItMatters: 'Production backend teams expect automated API and database regression tests.',
            requiredProficiency: 'Intermediate (fixtures, mocking, FastAPI TestClient)',
            learningTopics: ['Pytest fixtures & parametrize', 'FastAPI TestClient', 'Mocking external API calls'],
            recommendedResources: ['Pytest Official Docs', 'FastAPI Testing Tutorial'],
            miniProject: 'Write 15 automated unit and integration tests for an auth + CRUD backend.',
            estimatedHours: 6,
          },
          {
            skill: 'CI/CD',
            priority: 'Medium',
            whyItMatters: 'Automates linting, test execution, and container builds before code merges.',
            requiredProficiency: 'Foundational (GitHub Actions workflows)',
            learningTopics: ['Workflow YAML triggers', 'Automated pytest & flake8 checks', 'Build caching'],
            recommendedResources: ['GitHub Actions Quickstart'],
            miniProject: 'Add a .github/workflows/ci.yml pipeline running tests on every pull request.',
            estimatedHours: 5,
          },
          {
            skill: 'System Design',
            priority: 'Medium',
            whyItMatters: 'Evaluated in new-grad backend rounds for caching, rate limiting, and database scaling trade-offs.',
            requiredProficiency: 'Foundational (API scaling, caching, indexing)',
            learningTopics: ['Load balancing & caching patterns', 'Database indexing & read replicas', 'Rate limiting algorithms'],
            recommendedResources: ['System Design Primer (GitHub)'],
            miniProject: 'Write an architecture doc for a URL shortener handling 10k req/min with Redis caching.',
            estimatedHours: 10,
          },
        ],
        isDemoSeed: true,
        createdAt: now,
      },
    ],
    learningRoadmaps: [
      {
        id: 'roadmap-demo-1',
        userId: demoStudentId,
        targetCompany: 'Amazon',
        targetRole: 'Backend Python & AI Engineer',
        prepDays: 28,
        hoursPerDay: 2.5,
        prepLevel: 'Intermediate',
        weeklyMilestones: [
          { week: 1, theme: 'Python Internals, Pytest & Arrays/Hashing', outcome: 'Write clean modular Python with automated test coverage.' },
          { week: 2, theme: 'PostgreSQL Tuning, DBMS & Trees/Graphs', outcome: 'Solve medium tree/graph problems and optimize SQL joins.' },
          { week: 3, theme: 'Docker, CI/CD & FastAPI Mini-Project', outcome: 'Ship a containerized, CI-tested backend project to GitHub.' },
          { week: 4, theme: 'System Design, Behavioral STAR & Mock Interviews', outcome: 'Complete 2 full mock interviews and refine weak topics.' },
        ],
        tasks: [
          { id: 'rtask-1', week: 1, dayLabel: 'Day 1–2', category: 'Tech Skill', title: 'Python Typing, Asyncio & Pytest Fixtures', description: 'Refactor utility functions with type hints and write 10 pytest assertions.', estimatedMinutes: 120, completed: true },
          { id: 'rtask-2', week: 1, dayLabel: 'Day 3–4', category: 'DSA', title: 'Sliding Window & Two-Pointer Problem Set (8 problems)', description: 'Focus on variable window invariants and time complexity proof.', estimatedMinutes: 150, completed: true },
          { id: 'rtask-3', week: 1, dayLabel: 'Day 5–7', category: 'Core CS', title: 'OS Processes, Threads & Deadlock Prevention', description: 'Review Coffman conditions and mutex vs semaphore trade-offs.', estimatedMinutes: 90, completed: false },
          { id: 'rtask-4', week: 2, dayLabel: 'Day 8–10', category: 'Core CS', title: 'DBMS ACID, Isolation Levels & B+ Tree Indexing', description: 'Practice composite index ordering and SQL window functions.', estimatedMinutes: 120, completed: false },
          { id: 'rtask-5', week: 2, dayLabel: 'Day 11–14', category: 'DSA', title: 'BFS, DFS, Topological Sort & Heaps (10 problems)', description: 'Solve priority-queue and shortest-path interview classics.', estimatedMinutes: 150, completed: false },
          { id: 'rtask-6', week: 3, dayLabel: 'Day 15–17', category: 'Tech Skill', title: 'Containerize FastAPI + Postgres with Docker Compose', description: 'Create multi-stage Dockerfile and automated healthchecks.', estimatedMinutes: 120, completed: false },
          { id: 'rtask-7', week: 3, dayLabel: 'Day 18–21', category: 'Project', title: 'Add GitHub Actions CI + Pytest Suite to Portfolio Project', description: 'Ensure automated tests run cleanly on push.', estimatedMinutes: 135, completed: false },
          { id: 'rtask-8', week: 4, dayLabel: 'Day 22–25', category: 'Interview Prep', title: 'System Design: Rate Limiter & Caching Trade-offs', description: 'Sketch architecture diagrams and practice explaining bottlenecks.', estimatedMinutes: 120, completed: false },
          { id: 'rtask-9', week: 4, dayLabel: 'Day 26–28', category: 'Revision', title: 'Complete Timed AI Mock Interview & Review Weak Topics', description: 'Run a 30-min mixed technical + behavioral mock round.', estimatedMinutes: 90, completed: false },
        ],
        isDemoSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    knowledgeDocuments: kb.docs,
    knowledgeChunks: kb.chunks,
    interviewSessions: [
      {
        id: 'isess-demo-1',
        userId: demoStudentId,
        company: 'Amazon',
        role: 'Backend Python & AI Engineer',
        interviewType: 'Mixed',
        difficulty: 'Intermediate',
        durationMinutes: 30,
        status: 'completed',
        currentQuestion: null,
        turns: [
          {
            questionNumber: 1,
            question: 'How did you optimize PostgreSQL query latency during your FinStack Systems internship, and what trade-offs do indexes introduce?',
            topic: 'DBMS Indexing & Project Deep Dive',
            difficulty: 'Intermediate',
            studentAnswer:
              'We noticed slow reconciliation exports on large tables, so I added a composite index on (account_id, created_at) and cursor pagination instead of offset pagination, cutting latency by 32%. The trade-off is extra storage and slightly slower INSERTs.',
            score: 84,
            strengths: ['Concrete composite index column order', 'Identified cursor vs offset pagination benefit', 'Clearly stated write-amplification trade-off'],
            weakAreas: ['Did not mention EXPLAIN ANALYZE query plan verification'],
            missingConcepts: ['Query planner verification (EXPLAIN ANALYZE)', 'Covering index / index-only scans'],
            suggestedImprovements: ['Mention how you verified index usage with EXPLAIN ANALYZE before and after deployment.'],
            strongerAnswerExample:
              'After inspecting EXPLAIN ANALYZE and spotting sequential scans on 2M+ ledger rows, I introduced a composite index on (account_id, created_at) matching our equality-then-range filter, and switched to keyset pagination. Latency dropped 32%, while we monitored INSERT overhead and index bloat.',
            revisionTopics: ['PostgreSQL EXPLAIN ANALYZE', 'Leftmost Prefix Rule'],
          },
          {
            questionNumber: 2,
            question: 'Explain how you would design a thread-safe rate limiter for a public REST API.',
            topic: 'System Design & Concurrency',
            difficulty: 'Intermediate',
            studentAnswer:
              'I would use a Token Bucket or Sliding Window Counter stored in Redis using atomic Lua scripts or INCR with EXPIRE so multiple API workers stay consistent.',
            score: 76,
            strengths: ['Correct algorithm choices', 'Recognized distributed state in Redis and atomicity'],
            weakAreas: ['Missed failure mode if Redis becomes unreachable', 'Did not compare fixed window boundary spikes'],
            missingConcepts: ['Fail-open vs fail-closed fallback policy', 'HTTP 429 Retry-After headers'],
            suggestedImprovements: ['Include HTTP 429 response headers and graceful degradation if the Redis cluster experiences high latency.'],
            strongerAnswerExample:
              'I would implement a Sliding Window Counter in Redis using an atomic Lua script to prevent race conditions across FastAPI workers, return HTTP 429 with Retry-After headers on limit breach, and configure a fail-open local fallback if Redis times out.',
            revisionTopics: ['Redis Atomic Operations', 'Token Bucket vs Sliding Window'],
          },
        ],
        finalReport: {
          overallScore: 80,
          technicalCorrectness: 82,
          relevance: 85,
          conceptualUnderstanding: 79,
          communicationClarity: 81,
          completeness: 75,
          problemSolving: 78,
          summary:
            'Solid intermediate backend engineering performance with strong practical PostgreSQL and Redis grounding. Deepen explanations around query-plan verification and distributed failure fallbacks.',
          topStrengths: ['Clear articulation of real internship optimization impact', 'Solid distributed caching intuition'],
          priorityImprovements: ['Always state failure/degradation modes in system design answers', 'Reference diagnostic tools like EXPLAIN ANALYZE'],
          recommendedRevisionTopics: ['PostgreSQL Query Plans', 'Redis Rate Limiting & Fallbacks', 'Docker Multi-stage Builds'],
        },
        isDemoSeed: true,
        createdAt: now,
        completedAt: now,
      },
    ],
    announcements: [
      {
        id: 'ann-1',
        title: 'Campus Placement Drive — Backend & Cloud Roles',
        company: 'Amazon',
        body: 'Eligible final-year CSE/IT students with CGPA >= 7.5 can submit updated resumes via PlacementIQ AI before Friday.',
        deadline: '2026-12-28',
        createdBy: 'Dr. Meera Nair',
        createdAt: now,
      },
      {
        id: 'ann-2',
        title: 'Mock Interview Assessment Week',
        company: 'Placement Cell',
        body: 'Complete at least 2 AI Mock Interviews (1 Technical, 1 Mixed) before pre-placement orientation.',
        deadline: '2026-12-24',
        createdBy: 'Dr. Meera Nair',
        createdAt: now,
      },
    ],
  };
}

let cachedDb: DatabaseState | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDb(): DatabaseState {
  if (cachedDb) return cachedDb;
  ensureDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedDb = JSON.parse(raw) as DatabaseState;
      return cachedDb;
    } catch {
      // Corrupt file fallback to fresh seed
    }
  }
  cachedDb = createInitialDatabase();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(state: DatabaseState): void {
  ensureDir();
  cachedDb = state;
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}
