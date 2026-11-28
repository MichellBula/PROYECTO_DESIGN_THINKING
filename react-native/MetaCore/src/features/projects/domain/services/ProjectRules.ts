import type { DemoProject } from '../entities/DemoProject';

export function isProjectOpen(
  project: DemoProject
): boolean {
  const closing = new Date(
    `${project.closingDate}T23:59:59`
  );

  return (
    !Number.isNaN(closing.getTime()) &&
    closing.getTime() >= Date.now() &&
    project.vacancies > 0
  );
}

export function matchesProject(
  project: DemoProject,
  term: string
): boolean {
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  const text = [
    project.name,
    project.leader,
    project.category,
    project.description,
    ...project.requirements,
    ...project.skills,
    ...project.roles.map(role => role.name),
  ].join(' ');

  return normalize(text).includes(
    normalize(term.trim())
  );
}