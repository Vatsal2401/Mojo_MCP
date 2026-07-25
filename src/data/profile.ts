export interface ExperienceEntry {
  company: string;
  role: string;
  location: string;
  start: string;
  end: string;
  highlights: string[];
}

export interface ProjectEntry {
  name: string;
  stack: string[];
  period: string;
  highlights: string[];
}

export interface EducationEntry {
  degree: string;
  institution: string;
  location: string;
  period: string;
  relevant: string[];
}

export interface SkillCategories {
  distributedSystems: string[];
  backend: string[];
  languages: string[];
  databases: string[];
  aiMl: string[];
  frontend: string[];
  devops: string[];
}

export const identity = {
  name: "Vatsal S. Patel",
  tagline: "Distributed Systems · Backend Engineering · Data Infrastructure · Event-Driven Microservices",
  location: "Ahmedabad, Gujarat, India",
  email: "vatsalpatel9393@gmail.com",
  phone: "+91 93286 59556",
  linkedin: "https://www.linkedin.com/in/vatsal-patel-software/",
  github: "https://github.com/Vatsal2401",
};

export const summary =
  "Software Engineer with 3+ years building distributed backend systems and data infrastructure at scale. " +
  "Specialized in event-driven microservices, analytical pipelines on ClickHouse, and stateful service architecture. " +
  "At Saleshandy, designed a high-volume ClickHouse analytics pipeline for real-time email campaign metrics, " +
  "re-architected a stateful IMAP service via deterministic hash-based sharding to handle 10K+ concurrent connections, " +
  "and drove a 12.5x Kafka throughput improvement. Experienced with the full lifecycle of distributed systems: " +
  "capacity planning, sharding strategies, query optimization, and horizontal scaling.";

export const experience: ExperienceEntry[] = [
  {
    company: "Saleshandy",
    role: "Software Engineer",
    location: "Ahmedabad, IN",
    start: "Oct 2023",
    end: "Present",
    highlights: [
      "Distributed ClickHouse analytics pipeline: designed and owned a high-volume ingestion pipeline powering real-time email campaign metrics (opens, clicks, replies, sentiment) across a large B2B client base. Reduced query latency by 70% vs. MySQL through columnar schema design, materialized views, and index optimization.",
      "Stateful IMAP service sharding: conducted a performance audit and designed hash-based deterministic account sharding (MurmurHash3) to horizontally scale the stateful IMAP service, eliminating 35% redundant connections and scaling in-memory active connections to 10K+.",
      "Kafka distributed event processing: implemented batch processing in the trulyinbox-warmup-task-executor service, increasing throughput from 40 to 500 events/minute (12.5x improvement); architected for horizontal scaling to absorb 5x traffic spikes without degradation.",
      "Query & API performance: optimized critical MySQL queries and introduced connection pooling, reducing average API response time from 480ms to 110ms (77% improvement) across high-traffic endpoints.",
      "Saleshandy MCP server: working on a production MCP server exposing Saleshandy's outreach APIs as structured tools, enabling AI agents to manage sequences, import prospects, and query campaign analytics.",
    ],
  },
  {
    company: "Rapidops Inc.",
    role: "Software Engineer Intern",
    location: "Ahmedabad, IN",
    start: "Jan 2023",
    end: "Jul 2023",
    highlights: [
      "Built Apache Kafka event streaming pipelines to process real-time data across distributed microservices in a production environment.",
      "Developed React.js frontend features and RESTful Node.js APIs across multiple client projects in an agile team.",
      "Worked with PostgreSQL and MongoDB for data modeling and query optimization, improving application reliability.",
    ],
  },
];

export const projects: ProjectEntry[] = [
  {
    name: "AutoReel.in",
    stack: ["NestJS", "Python", "FastAPI", "FFmpeg", "Remotion", "AWS Lambda", "Redis/Celery", "React"],
    period: "2023 – Present",
    highlights: [
      "Independently built a multi-tool AI video SaaS (177 users, 409 projects, 163+ videos generated). Architected a fully async job queue system (Redis/Celery) decoupling heavy model inference from API response cycles, enabling parallel processing across generation pipelines.",
      "Engineered the Graphic Motion feature using Remotion with AWS Lambda for serverless, distributed video rendering at scale with programmatic animations, without a dedicated media server.",
      "Deployed a CLIP (ViT-L/14) B-roll matching engine via a Python/FastAPI microservice, fully decoupled from the NestJS core backend; achieved >85% semantic relevance accuracy on script-to-clip matching.",
    ],
  },
  {
    name: "Interview Platform",
    stack: ["React", "Node.js", "WebRTC", "WebSockets"],
    period: "2021 – 2022",
    highlights: [
      "Built a peer-to-peer video interview app using WebRTC (simple-peer) with a real-time collaborative code editor via WebSockets, supporting 100+ concurrent sessions.",
    ],
  },
];

export const skills: SkillCategories = {
  distributedSystems: ["ClickHouse", "Apache Kafka", "Redis", "hash-based sharding", "stateful service architecture", "horizontal scaling"],
  backend: ["NestJS", "Node.js", "Express.js", "FastAPI", "REST APIs", "GraphQL", "event-driven microservices"],
  languages: ["TypeScript", "JavaScript", "Python", "Go", "C++"],
  databases: ["ClickHouse", "MySQL", "PostgreSQL", "MongoDB (schema design, query optimization, connection pooling)"],
  aiMl: ["CLIP (ViT-L/14)", "OpenAI APIs", "HuggingFace", "Prompt Engineering", "FFmpeg"],
  frontend: ["React.js", "Next.js", "HTML5", "CSS3"],
  devops: ["Docker", "GitHub Actions", "Git", "Linux", "AWS (EC2/S3/Lambda)", "GCP"],
};

export const education: EducationEntry = {
  degree: "B.Tech, Information Technology",
  institution: "Dharmsinh Desai University",
  location: "Nadiad, Gujarat",
  period: "2019 – 2023",
  relevant: ["DBMS", "Operating Systems", "Computer Networks", "OOP", "Data Structures & Algorithms"],
};
