import { identity, summary, experience, projects, skills, education } from "../data/profile.js";

export function buildResumeMarkdown(): string {
  const lines: string[] = [];
  lines.push(`# ${identity.name}`);
  lines.push(`${identity.tagline}`);
  lines.push("");
  lines.push(
    `${identity.location} · ${identity.email} · ${identity.phone} · [LinkedIn](${identity.linkedin}) · [GitHub](${identity.github})`
  );
  lines.push("");
  lines.push(`## Summary`);
  lines.push(summary);
  lines.push("");
  lines.push(`## Experience`);
  for (const job of experience) {
    lines.push(`### ${job.role} — ${job.company} (${job.location})`);
    lines.push(`${job.start} – ${job.end}`);
    for (const h of job.highlights) lines.push(`- ${h}`);
    lines.push("");
  }
  lines.push(`## Projects`);
  for (const project of projects) {
    lines.push(`### ${project.name} (${project.period})`);
    lines.push(`Stack: ${project.stack.join(", ")}`);
    for (const h of project.highlights) lines.push(`- ${h}`);
    lines.push("");
  }
  lines.push(`## Technical Skills`);
  lines.push(`- **Distributed Systems**: ${skills.distributedSystems.join(", ")}`);
  lines.push(`- **Backend**: ${skills.backend.join(", ")}`);
  lines.push(`- **Languages**: ${skills.languages.join(", ")}`);
  lines.push(`- **Databases**: ${skills.databases.join(", ")}`);
  lines.push(`- **AI / ML**: ${skills.aiMl.join(", ")}`);
  lines.push(`- **Frontend**: ${skills.frontend.join(", ")}`);
  lines.push(`- **DevOps**: ${skills.devops.join(", ")}`);
  lines.push("");
  lines.push(`## Education`);
  lines.push(`**${education.degree}**, ${education.institution} (${education.location}), ${education.period}`);
  lines.push(`Relevant coursework: ${education.relevant.join(", ")}`);

  return lines.join("\n");
}
