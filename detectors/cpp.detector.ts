import { LanguageEnum, ProjectBuild, ProjectDeploy } from './auto.detector';

export interface ProjectDeployCpp extends ProjectDeploy {
    buildTool: string;
    compiler?: string;
}

export function detectCpp(filename: string): ProjectBuild | null {
  if (filename === 'CMakeLists.txt') {
    const deployObject: ProjectDeployCpp = {
      strategy: 'cpp-cmake',
      buildTool: 'cmake',
    };

    return {
      language: LanguageEnum.CPP,
      build: { buildTool: 'cmake' },
      deploy: deployObject,
    };
  }

  if (filename === 'Makefile' || filename === 'makefile') {
    const deployObject: ProjectDeployCpp = {
      strategy: 'cpp-make',
      buildTool: 'make',
    };

    return {
      language: LanguageEnum.CPP,
      build: { buildTool: 'make' },
      deploy: deployObject,
    };
  }

  if (filename === 'Configure') {
    const deployObject: ProjectDeployCpp = {
      strategy: 'cpp-openssl',
      buildTool: 'openssl',
    };

    return {
      language: LanguageEnum.CPP,
      build: { buildTool: 'openssl' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.vcxproj')) {
    const deployObject: ProjectDeployCpp = {
      strategy: 'cpp-msbuild',
      buildTool: 'msbuild',
    };

    return {
      language: LanguageEnum.CPP,
      build: { buildTool: 'msbuild' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.sln')) {
    const deployObject: ProjectDeployCpp = {
      strategy: 'cpp-msbuild',
      buildTool: 'msbuild',
    };

    return {
      language: LanguageEnum.CPP,
      build: { buildTool: 'msbuild' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.cpp') || filename.endsWith('.cxx') || filename.endsWith('.cc')) {
    const deployObject: ProjectDeployCpp = {
      strategy: 'cpp',
      buildTool: 'unknown',
    };

    return {
      language: LanguageEnum.CPP,
      build: { buildTool: 'unknown' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.hpp') || filename.endsWith('.hxx') || filename.endsWith('.hh')) {
    const deployObject: ProjectDeployCpp = {
      strategy: 'cpp',
      buildTool: 'unknown',
    };

    return {
      language: LanguageEnum.CPP,
      build: { buildTool: 'unknown' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.c')) {
    const deployObject: ProjectDeployCpp = {
      strategy: 'cpp',
      buildTool: 'unknown',
    };

    return {
      language: LanguageEnum.CPP,
      build: { buildTool: 'unknown' },
      deploy: deployObject,
    };
  }

  return null;
}
