import { LanguageEnum, ProjectBuild, ProjectDeploy } from './auto.detector';

export interface ProjectDeployNodejs extends ProjectDeploy {
    packageManager: string;
    nodeVersion?: string;
}

export function detectNodejs(filename: string): ProjectBuild | null {
  if (filename === 'package.json') {
    const deployObject: ProjectDeployNodejs = {
      strategy: 'nodejs-npm',
      packageManager: 'npm',
    };

    return {
      language: LanguageEnum.NODEJS,
      build: { packageManager: 'npm' },
      deploy: deployObject,
    };
  }

  if (filename === 'yarn.lock') {
    const deployObject: ProjectDeployNodejs = {
      strategy: 'nodejs-yarn',
      packageManager: 'yarn',
    };

    return {
      language: LanguageEnum.NODEJS,
      build: { packageManager: 'yarn' },
      deploy: deployObject,
    };
  }

  if (filename === 'pnpm-lock.yaml') {
    const deployObject: ProjectDeployNodejs = {
      strategy: 'nodejs-pnpm',
      packageManager: 'pnpm',
    };

    return {
      language: LanguageEnum.NODEJS,
      build: { packageManager: 'pnpm' },
      deploy: deployObject,
    };
  }

  if (filename === 'package-lock.json') {
    const deployObject: ProjectDeployNodejs = {
      strategy: 'nodejs-npm',
      packageManager: 'npm',
    };

    return {
      language: LanguageEnum.NODEJS,
      build: { packageManager: 'npm' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.js') && !filename.endsWith('.min.js')) {
    const deployObject: ProjectDeployNodejs = {
      strategy: 'nodejs',
      packageManager: 'unknown',
    };

    return {
      language: LanguageEnum.NODEJS,
      build: { packageManager: 'unknown' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.ts') && !filename.endsWith('.d.ts')) {
    const deployObject: ProjectDeployNodejs = {
      strategy: 'nodejs-typescript',
      packageManager: 'unknown',
    };

    return {
      language: LanguageEnum.NODEJS,
      build: { packageManager: 'typescript' },
      deploy: deployObject,
    };
  }

  if (filename === 'tsconfig.json') {
    const deployObject: ProjectDeployNodejs = {
      strategy: 'nodejs-typescript',
      packageManager: 'typescript',
    };

    return {
      language: LanguageEnum.NODEJS,
      build: { packageManager: 'typescript' },
      deploy: deployObject,
    };
  }

  return null;
}
