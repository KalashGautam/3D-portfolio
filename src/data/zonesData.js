export const ZONES_DATA = [
  {
    id: 'strisethu',
    badge: 'SANCTUM OF BLOSSOMS',
    title: 'StriSethu.in',
    subtitle: 'Production RAG AI Platform • 60 Concurrent Users • 98% Positive Feedback',
    description:
      'Live Retrieval-Augmented Generation platform deployed on Google Cloud Run (asia-south1) and Vercel. Built with a FastAPI backend, Chroma vector search, MongoDB Atlas persistence, Zoho Mail support, and cascading LLM routing using Gemini as primary with Groq fallback.',
    tags: ['FastAPI', 'Google Cloud Run', 'Vercel', 'Chroma RAG', 'Gemini + Groq', 'MongoDB Atlas'],
    position: { x: -46, z: -42 },
    padRadius: 4.2,
    color: 0xd946ef,
    accentColor: 0xf472b6,
    skyColor: 0xffe4e6,
    floorColor: 0x65a30d,
    links: [
      { label: 'Launch StriSethu.in', url: 'https://www.strisethu.in/', primary: true },
      { label: 'GitHub Profile', url: 'https://github.com/KalashGautam' }
    ],
    exhibits: [
      {
        id: 'ss-live',
        badge: 'LIVE PRODUCTION',
        title: 'StriSethu.in Platform',
        description:
          'Served 60 concurrent users with 98% positive feedback. Built for accessible menstrual health awareness with a botanical-themed frontend on Vercel.',
        tags: ['strisethu.in', '60 Concurrent Users', '98% Positive'],
        position: { x: -9, z: -6 },
        links: [{ label: 'Open Live App →', url: 'https://www.strisethu.in/', primary: true }]
      },
      {
        id: 'ss-rag',
        badge: 'VECTOR SEARCH',
        title: 'ChromaDB + MiniLM RAG',
        description:
          'Semantic retrieval pipeline powered by Hugging Face sentence-transformers/all-MiniLM-L6-v2 and Chroma vector store for grounded domain responses.',
        tags: ['ChromaDB', 'all-MiniLM-L6-v2', 'FastAPI'],
        position: { x: 9, z: -6 },
        links: []
      },
      {
        id: 'ss-llm',
        badge: 'HIGH AVAILABILITY',
        title: 'Cascading Gemini → Groq Router',
        description:
          'Routes queries to Google Gemini as the primary model with automatic fallback to Groq (llama-3.1-8b-instant) for zero-downtime latency resilience.',
        tags: ['Google Gemini API', 'Groq Fallback', 'Async FastAPI'],
        position: { x: -9, z: -18 },
        links: []
      },
      {
        id: 'ss-infra',
        badge: 'CLOUD & PERSISTENCE',
        title: 'Google Cloud Run + MongoDB',
        description:
          'Containerized backend deployed on Google Cloud Run with MongoDB (pymongo) session logging and support@strisethu.in via Zoho Mail.',
        tags: ['Google Cloud Run', 'MongoDB Atlas', 'Vercel', 'Zoho Mail'],
        position: { x: 9, z: -18 },
        links: [{ label: 'View GitHub', url: 'https://github.com/KalashGautam' }]
      }
    ]
  },
  {
    id: 'ai-safety',
    badge: 'CITADEL OF AEGIS',
    title: 'AI Safety, Privacy & Observability',
    subtitle: 'Google Model Armor • PII Scrubbing • Production Telemetry',
    description:
      'Defense-in-depth safety pipeline combining Google Model Armor guardrails, deterministic regex PII scrubbing for sensitive user queries, emergency medical fallback triggers, and full LLM latency/token tracing.',
    tags: ['Google Model Armor', 'Regex PII Guardrails', 'LangSmith', 'Responsible AI', 'FastAPI Middleware'],
    position: { x: 42, z: -48 },
    padRadius: 4.2,
    color: 0x06b6d4,
    accentColor: 0x38bdf8,
    skyColor: 0x061626,
    floorColor: 0x0f172a,
    links: [
      { label: 'Read Technical Articles', url: 'https://medium.com/@KalashGautam', primary: true },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/kalash-gautam/' }
    ],
    exhibits: [
      {
        id: 'as-armor',
        badge: 'INPUT / OUTPUT SHIELD',
        title: 'Google Model Armor Integration',
        description:
          'Screens incoming prompts and generated responses against prompt injection, jailbreak attempts, and unsafe content categories before reaching users.',
        tags: ['Google Model Armor', 'Responsible AI', 'Prompt Security'],
        position: { x: -9, z: -8 },
        links: []
      },
      {
        id: 'as-pii',
        badge: 'PRIVACY LAYER',
        title: 'Regex PII Scrubber & Crisis Guardrails',
        description:
          'Strips personally identifiable information before persistence and detects urgent medical distress signals to surface verified emergency helpline resources.',
        tags: ['Regex PII Scrubbing', 'Safety Guardrails', 'Privacy-First'],
        position: { x: 9, z: -8 },
        links: []
      },
      {
        id: 'as-obs',
        badge: 'TELEMETRY & ARTICLES',
        title: 'Observability & Responsible AI Writing',
        description:
          'End-to-end latency, fallback rate, and token tracking alongside published technical deep-dives on Responsible AI fairness and guardrails.',
        tags: ['LangSmith', 'Telemetry', 'Medium Publications'],
        position: { x: 0, z: -18 },
        links: [{ label: 'Read on Medium →', url: 'https://medium.com/@KalashGautam', primary: true }]
      }
    ]
  },
  {
    id: 'multi-agent',
    badge: 'NEXUS OF MONOLITHS',
    title: 'Multi-Agent Systems & Research',
    subtitle: 'LangGraph Orchestration • SIH Marine Data Architecture • Green Cloud ML',
    description:
      'Stateful multi-agent workflows built with LangChain and LangGraph, unified marine data platform architecture conceptualized for Smart India Hackathon (CMLRE), and technical publications on Green Cloud Computing.',
    tags: ['LangGraph', 'LangChain', 'Hugging Face', 'FAISS', 'Green Cloud ML', 'System Design'],
    position: { x: -48, z: 36 },
    padRadius: 4.2,
    color: 0xf59e0b,
    accentColor: 0xfbbf24,
    skyColor: 0x1a2634,
    floorColor: 0x92400e,
    links: [
      { label: 'Medium Publications', url: 'https://medium.com/@KalashGautam', primary: true },
      { label: 'Explore Repositories', url: 'https://github.com/KalashGautam' }
    ],
    exhibits: [
      {
        id: 'ma-langgraph',
        badge: 'AGENT ORCHESTRATION',
        title: 'LangGraph & Modular API Contracts',
        description:
          'Designing stateful agent graphs that plug cleanly into existing full-stack codebases behind strict REST/JSON API contracts.',
        tags: ['LangGraph', 'LangChain', 'API Contracts'],
        position: { x: -9, z: -8 },
        links: [{ label: 'Explore GitHub →', url: 'https://github.com/KalashGautam', primary: true }]
      },
      {
        id: 'ma-sih',
        badge: 'HACKATHON ARCHITECTURE',
        title: 'Unified Marine Data Platform (CMLRE)',
        description:
          'Smart India Hackathon concept unifying oceanographic, taxonomy, and biodiversity datasets with AI-assisted querying for marine researchers.',
        tags: ['Smart India Hackathon', 'CMLRE', 'Data Architecture'],
        position: { x: 9, z: -8 },
        links: []
      },
      {
        id: 'ma-green',
        badge: 'RESEARCH & COMMUNITY',
        title: 'ML in Green Cloud Computing',
        description:
          'Technical articles and research contributions exploring carbon-aware workload scheduling and energy-efficient ML inference.',
        tags: ['Green Cloud ML', 'Sustainability', 'Medium Articles'],
        position: { x: 0, z: -18 },
        links: [{ label: 'Read Articles →', url: 'https://medium.com/@KalashGautam', primary: true }]
      }
    ]
  },
  {
    id: 'connect',
    badge: 'SPIRE OF ZEPHYRS',
    title: 'Connect & Collaborate',
    subtitle: 'AI Engineering • Full-Stack Python/FastAPI • Remote & Freelance',
    description:
      'B.Tech IT (2023–2027) developer open to AI Engineering roles, remote backend/RAG consulting, and freelance product builds. Reach out directly via LinkedIn, GitHub, or email.',
    tags: ['Python', 'FastAPI', 'RAG Systems', 'GCP', 'Available for Remote & Freelance'],
    position: { x: 45, z: 34 },
    padRadius: 4.2,
    color: 0x10b981,
    accentColor: 0x34d399,
    skyColor: 0x38bdf8,
    floorColor: 0xf8fafc,
    links: [
      { label: 'LinkedIn Profile', url: 'https://www.linkedin.com/in/kalash-gautam/', primary: true },
      { label: 'GitHub (@KalashGautam)', url: 'https://github.com/KalashGautam' },
      { label: 'Email Kalash', url: 'mailto:kalashgautam995@gmail.com' }
    ],
    exhibits: [
      {
        id: 'co-linkedin',
        badge: 'PROFESSIONAL NETWORK',
        title: 'Connect on LinkedIn',
        description:
          'Open to off-campus AI Engineering placements, remote Python/FastAPI roles, and RAG integration freelance projects.',
        tags: ['LinkedIn', 'AI Engineering', 'Remote & Freelance'],
        position: { x: -9, z: -9 },
        links: [{ label: 'Open LinkedIn →', url: 'https://www.linkedin.com/in/kalash-gautam/', primary: true }]
      },
      {
        id: 'co-github',
        badge: 'OPEN SOURCE & CODE',
        title: 'GitHub (@KalashGautam)',
        description:
          'Inspect source code for StriSethu, RAG pipelines, FastAPI microservices, and interactive Three.js experiments.',
        tags: ['GitHub', 'Python', 'FastAPI', 'Three.js'],
        position: { x: 9, z: -9 },
        links: [{ label: 'Open GitHub →', url: 'https://github.com/KalashGautam', primary: true }]
      },
      {
        id: 'co-email',
        badge: 'DIRECT CONTACT',
        title: 'kalashgautam995@gmail.com',
        description:
          'Reach out directly via email to discuss freelance AI builds, hackathons, or engineering opportunities.',
        tags: ['Direct Email', 'Fast Response'],
        position: { x: 0, z: -18 },
        links: [{ label: 'Send Email →', url: 'mailto:kalashgautam995@gmail.com', primary: true }]
      }
    ]
  }
];