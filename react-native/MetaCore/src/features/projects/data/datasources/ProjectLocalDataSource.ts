import AsyncStorage from '@react-native-async-storage/async-storage';

import type { DemoProject } from '../../domain/entities/DemoProject';

const LOCAL_PROJECTS_KEY =
  '@metacore/demo-created-projects';

export class ProjectLocalDataSource {
  async readLocalProjects(): Promise<DemoProject[]> {
    const raw = await AsyncStorage.getItem(
      LOCAL_PROJECTS_KEY
    );

    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is DemoProject =>
        typeof item === 'object' &&
        item !== null &&
        'id' in item &&
        typeof item.id === 'string' &&
        item.id.startsWith('local-project-') &&
        'name' in item &&
        typeof item.name === 'string' &&
        'roles' in item &&
        Array.isArray(item.roles)
    );
  }

  async writeLocalProjects(
    projects: DemoProject[]
  ): Promise<void> {
    const created = projects.filter(item =>
      item.id.startsWith('local-project-')
    );

    await AsyncStorage.setItem(
      LOCAL_PROJECTS_KEY,
      JSON.stringify(created)
    );
  }
}