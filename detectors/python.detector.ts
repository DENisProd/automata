import { LanguageEnum, ProjectBuild, ProjectDeploy } from './auto.detector';

export interface ProjectDeployPython extends ProjectDeploy {
    packageManager: string;
    pythonVersion?: string;
}

export function detectPython(filename: string): ProjectBuild | null {
  if (filename === 'requirements.txt') {
    const deployObject: ProjectDeployPython = {
      strategy: 'python-pip',
      packageManager: 'pip',
    };

    return {
      language: LanguageEnum.PYTHON,
      build: { packageManager: 'pip' },
      deploy: deployObject,
    };
  }

  if (filename === 'pyproject.toml') {
    const deployObject: ProjectDeployPython = {
      strategy: 'python-poetry',
      packageManager: 'poetry',
    };

    return {
      language: LanguageEnum.PYTHON,
      build: { packageManager: 'poetry' },
      deploy: deployObject,
    };
  }

  if (filename === 'Pipfile') {
    const deployObject: ProjectDeployPython = {
      strategy: 'python-pipenv',
      packageManager: 'pipenv',
    };

    return {
      language: LanguageEnum.PYTHON,
      build: { packageManager: 'pipenv' },
      deploy: deployObject,
    };
  }

  if (filename === 'environment.yml' || filename === 'conda.yml') {
    const deployObject: ProjectDeployPython = {
      strategy: 'python-conda',
      packageManager: 'conda',
    };

    return {
      language: LanguageEnum.PYTHON,
      build: { packageManager: 'conda' },
      deploy: deployObject,
    };
  }

  if (filename === 'setup.py') {
    const deployObject: ProjectDeployPython = {
      strategy: 'python-setuptools',
      packageManager: 'setuptools',
    };

    return {
      language: LanguageEnum.PYTHON,
      build: { packageManager: 'setuptools' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.py')) {
    const deployObject: ProjectDeployPython = {
      strategy: 'python',
      packageManager: 'unknown',
    };

    return {
      language: LanguageEnum.PYTHON,
      build: { packageManager: 'unknown' },
      deploy: deployObject,
    };
  }

  if (filename.endsWith('.ipynb')) {
    const deployObject: ProjectDeployPython = {
      strategy: 'python-jupyter',
      packageManager: 'jupyter',
    };

    return {
      language: LanguageEnum.PYTHON,
      build: { packageManager: 'jupyter' },
      deploy: deployObject,
    };
  }

  return null;
}
