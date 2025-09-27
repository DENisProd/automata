import { LanguageEnum, ProjectBuild, ProjectDeploy } from './auto.detector';

export interface ProjectDeployGo extends ProjectDeploy {
    buildTool: string;
    goVersion?: string;
}

export function detectGo(filename: string): ProjectBuild | null {
  if (filename === 'go.mod') {
    const deployObject: ProjectDeployGo = {
      strategy: 'go-modules',
      buildTool: 'go-modules',
    };

    return {
      language: LanguageEnum.GO,
      build: { buildTool: 'go-modules' },
      deploy: deployObject,
    };
  }

  if (filename === 'go.sum') {
    const deployObject: ProjectDeployGo = {
      strategy: 'go-modules',
      buildTool: 'go-modules',
    };

    return {
      language: LanguageEnum.GO,
      build: { buildTool: 'go-modules' },
      deploy: deployObject,
    };
  }

  if (filename === 'Gopkg.toml') {
    const deployObject: ProjectDeployGo = {
      strategy: 'go-dep',
      buildTool: 'dep',
    };

    return {
      language: LanguageEnum.GO,
      build: { buildTool: 'dep' },
      deploy: deployObject,
    };
  }

  if (filename === 'Gopkg.lock') {
    const deployObject: ProjectDeployGo = {
      strategy: 'go-dep',
      buildTool: 'dep',
    };

    return {
      language: LanguageEnum.GO,
      build: { buildTool: 'dep' },
      deploy: deployObject,
    };
  }

  if (filename === 'glide.yaml') {
    const deployObject: ProjectDeployGo = {
      strategy: 'go-glide',
      buildTool: 'glide',
    };

    return {
      language: LanguageEnum.GO,
      build: { buildTool: 'glide' },
      deploy: deployObject,
    };
  }

  if (filename === 'glide.lock') {
    const deployObject: ProjectDeployGo = {
      strategy: 'go-glide',
      buildTool: 'glide',
    };

    return {
      language: LanguageEnum.GO,
      build: { buildTool: 'glide' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.go')) {
    const deployObject: ProjectDeployGo = {
      strategy: 'go',
      buildTool: 'unknown',
    };

    return {
      language: LanguageEnum.GO,
      build: { buildTool: 'unknown' },
      deploy: deployObject,
    };
  }

  return null;
}
