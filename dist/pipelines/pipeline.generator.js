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
exports.PipelineGenerator = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
class PipelineGenerator {
    generatePipelines(projects, config) {
        const scripts = [];
        if (config.type === 'github') {
            scripts.push(this.generateGitHubActions(projects, config));
        }
        else if (config.type === 'gitlab') {
            scripts.push(this.generateGitLabCI(projects, config));
        }
        return scripts;
    }
    generateGitHubActions(projects, config) {
        let content = `name: Build and Deploy

on:
  push:
    branches: [ ${config.branch} ]
  pull_request:
    branches: [ ${config.branch} ]

env:
  REGISTRY: ${config.dockerRegistry || 'ghcr.io'}
  IMAGE_NAME: \$\{\{ github.repository \}\}

jobs:
`;
        // Добавляем job для каждого типа проекта
        const projectTypes = new Set(projects.projects.map(p => p.type));
        for (const projectType of projectTypes) {
            content += this.generateGitHubJob(projectType, projects.projects.filter(p => p.type === projectType));
        }
        // Добавляем job для развертывания
        if (config.sshHost) {
            content += this.generateGitHubDeployJob(projects, config);
        }
        return {
            name: '.github/workflows/deploy.yml',
            content,
            type: 'github-actions'
        };
    }
    generateGitHubJob(projectType, projects) {
        const jobName = `build-${projectType}`;
        let content = `
  ${jobName}:
    runs-on: ubuntu-latest
    steps:
    - name: Checkout code
      uses: actions/checkout@v4
      
    - name: Set up Docker Buildx
      uses: docker/setup-buildx-action@v3
`;
        switch (projectType) {
            case 'docker':
                content += this.generateDockerBuildSteps(projects);
                break;
            case 'java':
                content += this.generateJavaBuildSteps(projects);
                break;
            case 'nodejs':
                content += this.generateNodejsBuildSteps(projects);
                break;
            case 'python':
                content += this.generatePythonBuildSteps(projects);
                break;
            case 'go':
                content += this.generateGoBuildSteps(projects);
                break;
            case 'cpp':
                content += this.generateCppBuildSteps(projects);
                break;
        }
        return content;
    }
    generateDockerBuildSteps(projects) {
        let content = `
    - name: Login to Container Registry
      uses: docker/login-action@v3
      with:
        registry: \${{ env.REGISTRY }}
        username: \$\{\{ github.actor \}\}
        password: \$\{\{ secrets.GITHUB_TOKEN \}\}
`;
        for (const project of projects) {
            content += `
    - name: Build and push ${project.name}
      uses: docker/build-push-action@v5
      with:
        context: ./${project.name}
        push: true
        tags: \${{ env.REGISTRY }}/\${{ env.IMAGE_NAME }}-${project.name}:latest
`;
        }
        return content;
    }
    generateJavaBuildSteps(projects) {
        return `
    - name: Set up JDK 17
      uses: actions/setup-java@v4
      with:
        java-version: '17'
        distribution: 'temurin'
        
    - name: Cache Maven dependencies
      uses: actions/cache@v3
      with:
        path: ~/.m2
        key: \${{ runner.os }}-m2-\${{ hashFiles('**/pom.xml') }}
        
    - name: Build with Maven
      run: |
${projects.map(p => `        cd ${p.name} && ./mvnw clean package`).join('\n')}
`;
    }
    generateNodejsBuildSteps(projects) {
        return `
    - name: Set up Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '18'
        cache: 'npm'
        
    - name: Install dependencies
      run: |
${projects.map(p => `        cd ${p.name} && npm ci`).join('\n')}
        
    - name: Build
      run: |
${projects.map(p => `        cd ${p.name} && npm run build`).join('\n')}
`;
    }
    generatePythonBuildSteps(projects) {
        return `
    - name: Set up Python
      uses: actions/setup-python@v4
      with:
        python-version: '3.11'
        
    - name: Install dependencies
      run: |
${projects.map(p => `        cd ${p.name} && pip install -r requirements.txt`).join('\n')}
        
    - name: Run tests
      run: |
${projects.map(p => `        cd ${p.name} && python -m pytest`).join('\n')}
`;
    }
    generateGoBuildSteps(projects) {
        return `
    - name: Set up Go
      uses: actions/setup-go@v4
      with:
        go-version: '1.21'
        
    - name: Build
      run: |
${projects.map(p => `        cd ${p.name} && go build -o bin/${p.name}`).join('\n')}
`;
    }
    generateCppBuildSteps(projects) {
        return `
    - name: Install dependencies
      run: |
        sudo apt-get update
        sudo apt-get install -y build-essential cmake
        
    - name: Build
      run: |
${projects.map(p => `        cd ${p.name} && mkdir build && cd build && cmake .. && make`).join('\n')}
`;
    }
    generateGitHubDeployJob(projects, config) {
        return `
  deploy:
    needs: [${Array.from(new Set(projects.projects.map(p => p.type))).map(t => `build-${t}`).join(', ')}]
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/${config.branch}'
    
    steps:
    - name: Checkout code
      uses: actions/checkout@v4
      
    - name: Deploy to server
      uses: appleboy/ssh-action@v1.0.0
      with:
        host: ${config.sshHost}
        username: \${{ secrets.SSH_USERNAME }}
        key: \${{ secrets.SSH_PRIVATE_KEY }}
        script: |
          cd ${config.deployPath || '/opt/apps'}
          git pull origin ${config.branch}
          docker-compose down
          docker-compose up -d --build
`;
    }
    generateGitLabCI(projects, config) {
        let content = `stages:
  - build
  - test
  - deploy

variables:
  DOCKER_REGISTRY: ${config.dockerRegistry || 'registry.gitlab.com'}
  IMAGE_NAME: $CI_REGISTRY_IMAGE

`;
        // Добавляем job для каждого проекта
        for (const project of projects.projects) {
            content += this.generateGitLabJob(project);
        }
        // Добавляем job для развертывания
        if (config.sshHost) {
            content += this.generateGitLabDeployJob(projects, config);
        }
        return {
            name: '.gitlab-ci.yml',
            content,
            type: 'gitlab-ci'
        };
    }
    generateGitLabJob(project) {
        const jobName = `build-${project.name}`;
        let content = `${jobName}:
  stage: build
  image: ${this.getGitLabImage(project.type)}
  script:
`;
        switch (project.type) {
            case 'docker':
                content += `    - docker build -t $IMAGE_NAME-${project.name}:latest ./${project.name}
    - docker push $IMAGE_NAME-${project.name}:latest
`;
                break;
            case 'java':
                content += `    - cd ${project.name}
    - ./mvnw clean package
    - cp target/*.jar ../artifacts/
`;
                break;
            case 'nodejs':
                content += `    - cd ${project.name}
    - npm ci
    - npm run build
    - cp -r dist ../artifacts/${project.name}/
`;
                break;
            case 'python':
                content += `    - cd ${project.name}
    - pip install -r requirements.txt
    - python -m pytest
    - cp -r . ../artifacts/${project.name}/
`;
                break;
            case 'go':
                content += `    - cd ${project.name}
    - go mod tidy
    - go build -o ../artifacts/${project.name}
`;
                break;
            case 'cpp':
                content += `    - cd ${project.name}
    - mkdir build && cd build
    - cmake ..
    - make
    - cp ${project.name} ../../artifacts/
`;
                break;
        }
        content += `  artifacts:
    paths:
      - artifacts/
    expire_in: 1 hour
`;
        return content + '\n';
    }
    getGitLabImage(projectType) {
        const images = {
            'docker': 'docker:latest',
            'java': 'maven:3.8-openjdk-17',
            'nodejs': 'node:18-alpine',
            'python': 'python:3.11-alpine',
            'go': 'golang:1.21-alpine',
            'cpp': 'gcc:latest'
        };
        return images[projectType] || 'alpine:latest';
    }
    generateGitLabDeployJob(projects, config) {
        return `deploy:
  stage: deploy
  image: alpine:latest
  before_script:
    - apk add --no-cache openssh-client
    - eval $(ssh-agent -s)
    - echo "$SSH_PRIVATE_KEY" | tr -d '\r' | ssh-add -
    - mkdir -p ~/.ssh
    - chmod 700 ~/.ssh
    - ssh-keyscan ${config.sshHost} >> ~/.ssh/known_hosts
  script:
    - ssh $SSH_USERNAME@${config.sshHost} "cd ${config.deployPath || '/opt/apps'} && git pull origin ${config.branch} && docker-compose down && docker-compose up -d --build"
  only:
    - ${config.branch}
`;
    }
    savePipelines(scripts, outputDir) {
        return __awaiter(this, void 0, void 0, function* () {
            yield fs_1.default.promises.mkdir(outputDir, { recursive: true });
            for (const script of scripts) {
                const filePath = path_1.default.join(outputDir, script.name);
                yield fs_1.default.promises.mkdir(path_1.default.dirname(filePath), { recursive: true });
                yield fs_1.default.promises.writeFile(filePath, script.content, 'utf8');
            }
        });
    }
}
exports.PipelineGenerator = PipelineGenerator;
