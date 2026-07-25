import { z } from "zod";
import { identity, summary, experience, projects, skills, education } from "../data/profile.js";
import { buildResumeMarkdown } from "./format.js";

type ToolResult = { content: Array<{ type: "text"; text: string }> };

function json(data: unknown): ToolResult {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

function text(value: string): ToolResult {
  return { content: [{ type: "text", text: value }] };
}

export const profileToolDefinitions = {
  get_profile_summary: {
    description: "Get Vatsal Patel's name, title, location, and a short professional summary.",
    inputSchema: {},
  },
  get_work_experience: {
    description:
      "Get Vatsal Patel's work experience. Optionally filter to a single company (case-insensitive substring match).",
    inputSchema: {
      company: z.string().optional().describe("Filter to a specific company, e.g. \"Saleshandy\""),
    },
  },
  get_projects: {
    description: "Get Vatsal Patel's personal/side projects. Optionally filter by project name.",
    inputSchema: {
      name: z.string().optional().describe("Filter to a specific project, e.g. \"AutoReel\""),
    },
  },
  get_skills: {
    description:
      "Get Vatsal Patel's technical skills, grouped by category. Optionally filter to one category.",
    inputSchema: {
      category: z
        .enum(["distributedSystems", "backend", "languages", "databases", "aiMl", "frontend", "devops"])
        .optional()
        .describe("Filter to a specific skill category"),
    },
  },
  get_education: {
    description: "Get Vatsal Patel's educational background.",
    inputSchema: {},
  },
  get_contact_info: {
    description: "Get Vatsal Patel's contact details (email, phone, location, LinkedIn, GitHub).",
    inputSchema: {},
  },
  search_profile: {
    description:
      "Search across Vatsal Patel's entire profile (summary, experience, projects, skills, education) for a keyword or phrase and return matching snippets.",
    inputSchema: {
      query: z.string().min(1).describe("Keyword or phrase to search for, e.g. \"Kafka\" or \"ClickHouse\""),
    },
  },
  get_resume_markdown: {
    description: "Get Vatsal Patel's full resume as a single formatted Markdown document.",
    inputSchema: {},
  },
} as const;

export async function handleGetProfileSummary(): Promise<ToolResult> {
  return json({ ...identity, summary });
}

export async function handleGetWorkExperience(args: { company?: string }): Promise<ToolResult> {
  const filtered = args.company
    ? experience.filter((job) => job.company.toLowerCase().includes(args.company!.toLowerCase()))
    : experience;
  if (args.company && filtered.length === 0) {
    return text(`No work experience found matching company "${args.company}". Known companies: ${experience.map((e) => e.company).join(", ")}.`);
  }
  return json(filtered);
}

export async function handleGetProjects(args: { name?: string }): Promise<ToolResult> {
  const filtered = args.name
    ? projects.filter((p) => p.name.toLowerCase().includes(args.name!.toLowerCase()))
    : projects;
  if (args.name && filtered.length === 0) {
    return text(`No project found matching "${args.name}". Known projects: ${projects.map((p) => p.name).join(", ")}.`);
  }
  return json(filtered);
}

export async function handleGetSkills(args: { category?: keyof typeof skills }): Promise<ToolResult> {
  if (args.category) {
    return json({ [args.category]: skills[args.category] });
  }
  return json(skills);
}

export async function handleGetEducation(): Promise<ToolResult> {
  return json(education);
}

export async function handleGetContactInfo(): Promise<ToolResult> {
  return json({
    name: identity.name,
    email: identity.email,
    phone: identity.phone,
    location: identity.location,
    linkedin: identity.linkedin,
    github: identity.github,
  });
}

export async function handleSearchProfile(args: { query: string }): Promise<ToolResult> {
  const q = args.query.toLowerCase();
  const matches: Array<{ section: string; snippet: string }> = [];

  const consider = (section: string, haystack: string) => {
    if (haystack.toLowerCase().includes(q)) {
      matches.push({ section, snippet: haystack });
    }
  };

  consider("summary", summary);
  for (const job of experience) {
    consider(`experience:${job.company}:role`, `${job.role} at ${job.company} (${job.start} – ${job.end})`);
    for (const h of job.highlights) consider(`experience:${job.company}:highlight`, h);
  }
  for (const project of projects) {
    consider(`project:${project.name}:stack`, `${project.name} stack: ${project.stack.join(", ")}`);
    for (const h of project.highlights) consider(`project:${project.name}:highlight`, h);
  }
  for (const [category, items] of Object.entries(skills)) {
    consider(`skills:${category}`, `${category}: ${items.join(", ")}`);
  }
  consider("education", `${education.degree}, ${education.institution}, ${education.relevant.join(", ")}`);

  if (matches.length === 0) {
    return text(`No matches found for "${args.query}".`);
  }
  return json({ query: args.query, matchCount: matches.length, matches });
}

export async function handleGetResumeMarkdown(): Promise<ToolResult> {
  return text(buildResumeMarkdown());
}
