"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildGenerator = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
class BuildGenerator {
    generateBuildScripts(projects) {
        const scripts = [];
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
    generateMakefile(projects) {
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
    generateDockerCompose(projects) {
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
    generateProjectScript(project) {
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
    getCleanCommand(type) {
        const cleanCommands = {
            'docker': 'docker rmi $(docker images -q) 2>/dev/null || true',
            'java': 'rm -rf target/ .mvn/wrapper/maven-wrapper.jar',
            'python': 'rm -rf __pycache__/ .pytest_cache/ dist/ build/ *.egg-info/',
            'nodejs': 'rm -rf node_modules/ dist/ build/',
            'go': 'go clean -cache -modcache -testcache',
            'cpp': 'rm -rf build/ *.o *.so *.a'
        };
        return cleanCommands[type] || 'echo "No clean command defined"';
    }
    saveScripts(scripts, outputDir) {
        return __awaiter(this, void 0, void 0, function* () {
            yield fs_1.default.promises.mkdir(outputDir, { recursive: true });
            for (const script of scripts) {
                const filePath = path_1.default.join(outputDir, script.name);
                yield fs_1.default.promises.writeFile(filePath, script.content, 'utf8');
                // Делаем shell скрипты исполняемыми
                if (script.type === 'shell') {
                    yield fs_1.default.promises.chmod(filePath, 0o755);
                }
            }
        });
    }
}
exports.BuildGenerator = BuildGenerator;
