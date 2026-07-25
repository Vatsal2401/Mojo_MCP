import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { SERVER_NAME, SERVER_VERSION } from "../utils/config.js";
import { buildResumeMarkdown } from "../tools/format.js";
import {
  profileToolDefinitions,
  handleGetProfileSummary,
  handleGetWorkExperience,
  handleGetProjects,
  handleGetSkills,
  handleGetEducation,
  handleGetContactInfo,
  handleSearchProfile,
  handleGetResumeMarkdown,
} from "../tools/profile.js";

const PROFILE_RESOURCE_URI = "profile://full";

export function createMcpServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

  server.registerTool(
    "get_profile_summary",
    profileToolDefinitions.get_profile_summary,
    handleGetProfileSummary
  );
  server.registerTool(
    "get_work_experience",
    profileToolDefinitions.get_work_experience,
    handleGetWorkExperience
  );
  server.registerTool("get_projects", profileToolDefinitions.get_projects, handleGetProjects);
  server.registerTool("get_skills", profileToolDefinitions.get_skills, handleGetSkills);
  server.registerTool("get_education", profileToolDefinitions.get_education, handleGetEducation);
  server.registerTool("get_contact_info", profileToolDefinitions.get_contact_info, handleGetContactInfo);
  server.registerTool("search_profile", profileToolDefinitions.search_profile, handleSearchProfile);
  server.registerTool(
    "get_resume_markdown",
    profileToolDefinitions.get_resume_markdown,
    handleGetResumeMarkdown
  );

  server.registerResource(
    "resume",
    PROFILE_RESOURCE_URI,
    {
      title: "Vatsal Patel — Full Resume",
      description: "Vatsal Patel's complete resume as Markdown: summary, experience, projects, skills, education.",
      mimeType: "text/markdown",
    },
    async () => ({
      contents: [
        {
          uri: PROFILE_RESOURCE_URI,
          mimeType: "text/markdown",
          text: buildResumeMarkdown(),
        },
      ],
    })
  );

  server.registerPrompt(
    "introduce_me",
    {
      title: "Introduce Vatsal Patel",
      description: "Generate an introduction of Vatsal Patel tailored to a given audience.",
      argsSchema: {
        audience: z
          .string()
          .optional()
          .describe('Who the introduction is for, e.g. "recruiter", "technical interviewer", "networking event". Defaults to general audience.'),
      },
    },
    async ({ audience }) => {
      const who = audience?.trim() || "a general audience";
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Using the get_profile_summary, get_work_experience, get_projects, get_skills, and get_education tools on this MCP server, write a concise, natural introduction of Vatsal Patel tailored for ${who}. Ground every claim in the tool output — don't invent details.`,
            },
          },
        ],
      };
    }
  );

  return server;
}
