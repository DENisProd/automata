import { LanguageEnum, ProjectBuild, ProjectDeploy } from './auto.detector';

export interface ProjectDeployDocker extends ProjectDeploy {
    image: string,
}

export function detectDocker(filename: string): ProjectBuild | null {
  if (filename === 'Dockerfile' || filename.endsWith('.dockerfile')) {
    const deployObject: ProjectDeployDocker = {
      strategy: 'docker',
      image: 'repository',
    };

    return {
      language: LanguageEnum.DOCKER,
      build: null,
      deploy: deployObject,
    };
  }
  return null;
}