import { LanguageEnum, ProjectBuild, ProjectDeploy } from './auto.detector';

export interface ProjectDeployJava extends ProjectDeploy {
    buildTool: string;
    mainClass?: string;
}

export function detectJava(filename: string): ProjectBuild | null {
  if (filename === 'pom.xml') {
    const deployObject: ProjectDeployJava = {
      strategy: 'java-maven',
      buildTool: 'maven',
    };

    return {
      language: LanguageEnum.JAVA,
      build: { buildTool: 'maven' },
      deploy: deployObject,
    };
  }

  if (filename === 'build.gradle' || filename === 'build.gradle.kts') {
    const deployObject: ProjectDeployJava = {
      strategy: 'java-gradle',
      buildTool: 'gradle',
    };

    return {
      language: LanguageEnum.JAVA,
      build: { buildTool: 'gradle' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.java')) {
    const deployObject: ProjectDeployJava = {
      strategy: 'java',
      buildTool: 'unknown',
    };

    return {
      language: LanguageEnum.JAVA,
      build: { buildTool: 'unknown' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.jar')) {
    const deployObject: ProjectDeployJava = {
      strategy: 'java-jar',
      buildTool: 'jar',
    };

    return {
      language: LanguageEnum.JAVA,
      build: { buildTool: 'jar' },
      deploy: deployObject,
    };
  }

  return null;
}
