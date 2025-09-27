import { ProjectInfo, CollectedProjects } from '../collectors/project.collector';
import fs from 'fs';
import path from 'path';

export interface BuildScript {
  name: string;
  content: string;
  type: 'shell' | 'docker-compose' | 'makefile';
}

export class BuildGenerator {
  generateBuildScripts(projects: CollectedProjects): BuildScript[] {
    const scripts: BuildScript[] = [];
    
    // Генерируем общий Makefile
    scripts.push(this.generateMakefile(projects));
    
    // Генерируем docker-compose.yml если есть Docker проекты
    if (projects.summary.byType.docker > 0) {
      scripts.push(this.generateDockerCompose(projects));
    }
    
    // Генерируем скрипты для каждого типа проекта
    for (const project of projects.projects) {
      scripts.push(this.generateProjectScript(project));
    }
    
    return scripts;
  }

  private generateMakefile(projects: CollectedProjects): BuildScript {
    let content = `# Auto-generated Makefile for ${projects.summary.total} projects
.PHONY: build deploy clean all

# Build all projects
build:
`;
    for (const project of projects.projects) {
      content += `\t@echo "Building ${project.name}..."\n`;
      content += `\t@$(MAKE) ${project.name}-build\n`;
    }

    content += `\n# Deploy all projects\ndeploy:\n`;
    for (const project of projects.projects) {
      content += `\t@echo "Deploying ${project.name}..."\n`;
      content += `\t@$(MAKE) ${project.name}-deploy\n`;
    }

    content += `\n# Clean all projects\nclean:\n`;
    for (const project of projects.projects) {
      content += `\t@echo "Cleaning ${project.name}..."\n`;
      content += `\t@$(MAKE) ${project.name}-clean\n`;
    }

    content += `\n# Build and deploy all\nall: build deploy\n`;

    // Добавляем цели для каждого проекта
    for (const project of projects.projects) {
      content += `\n# ${project.name} targets\n`;
      content += `${project.name}-build:\n`;
      content += `\t@cd "${project.path}" && \\\n`;
      for (const command of project.buildCommands) {
        content += `\t${command} && \\\n`;
      }
      content += `\techo "${project.name} built successfully"\n`;

      content += `\n${project.name}-deploy:\n`;
      content += `\t@cd "${project.path}" && \\\n`;
      for (const command of project.deployCommands) {
        content += `\t${command} && \\\n`;
      }
      content += `\techo "${project.name} deployed successfully"\n`;

      content += `\n${project.name}-clean:\n`;
      content += `\t@cd "${project.path}" && \\\n`;
      content += `\t${this.getCleanCommand(project.type)}\n`;
    }

    return {
      name: 'Makefile',
      content,
      type: 'makefile'
    };
  }

  private generateDockerCompose(projects: CollectedProjects): BuildScript {
    let content = `version: '3.8'

services:
`;

    for (const project of projects.projects) {
      if (project.type === 'docker') {
        content += `  ${project.name}:
    build:
      context: ${project.path}
      dockerfile: Dockerfile
    ports:
      - "8080:8080"
    environment:
      - NODE_ENV=production
    networks:
      - app-network

`;
      }
    }

    content += `networks:
  app-network:
    driver: bridge
`;

    return {
      name: 'docker-compose.yml',
      content,
      type: 'docker-compose'
    };
  }

  private generateProjectScript(project: ProjectInfo): BuildScript {
    const scriptName = `build-${project.name}.sh`;
    let content = `#!/bin/bash
# Build script for ${project.name} (${project.type})
set -e

echo "Building ${project.name}..."

cd "${project.path}"

`;

    for (const command of project.buildCommands) {
      content += `echo "Running: ${command}"\n`;
      content += `${command}\n`;
      content += `echo "Command completed successfully"\n\n`;
    }

    content += `echo "${project.name} built successfully!"\n`;

    return {
      name: scriptName,
      content,
      type: 'shell'
    };
  }

  private getCleanCommand(type: string): string {
    const cleanCommands: Record<string, string> = {
      'docker': 'docker rmi $(docker images -q) 2>/dev/null || true',
      'java': 'rm -rf target/ .mvn/wrapper/maven-wrapper.jar',
      'python': 'rm -rf __pycache__/ .pytest_cache/ dist/ build/ *.egg-info/',
      'nodejs': 'rm -rf node_modules/ dist/ build/',
      'go': 'go clean -cache -modcache -testcache',
      'cpp': 'rm -rf build/ *.o *.so *.a'
    };
    
    return cleanCommands[type] || 'echo "No clean command defined"';
  }

  async saveScripts(scripts: BuildScript[], outputDir: string): Promise<void> {
    await fs.promises.mkdir(outputDir, { recursive: true });
    
    for (const script of scripts) {
      const filePath = path.join(outputDir, script.name);
      await fs.promises.writeFile(filePath, script.content, 'utf8');
      
      // Делаем shell скрипты исполняемыми
      if (script.type === 'shell') {
        await fs.promises.chmod(filePath, 0o755);
      }
    }
  }
}
