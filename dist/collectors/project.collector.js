"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProjectCollector = void 0;
const path_1 = __importDefault(require("path"));
class ProjectCollector {
    constructor() {
        this.projects = [];
    }
    collect(folderAnalyses) {
        this.projects = [];
        const rootProjects = this.findRootProjects(folderAnalyses);
        for (const projectPath of rootProjects) {
            const projectInfo = this.analyzeRootProject(projectPath);
            if (projectInfo) {
                this.projects.push(projectInfo);
            }
        }
        return {
            projects: this.projects,
            summary: this.generateSummary()
        };
    }
    findRootProjects(folderAnalyses) {
        const rootProjects = new Set();
        for (const analysis of folderAnalyses) {
            if (this.hasProjectRootFiles(analysis.folder)) {
                rootProjects.add(analysis.folder);
            }
        }
        return Array.from(rootProjects);
    }
    analyzeRootProject(projectPath) {
        const projectName = path_1.default.basename(projectPath);
        // Определяем тип проекта по файлам
        const projectType = this.determineProjectType(projectPath);
        if (!projectType || projectType === 'unknown') {
            return null;
        }
        const buildStrategy = this.getBuildStrategy(projectType);
        const buildCommands = this.getBuildCommands(projectType, projectPath);
        const deployCommands = this.getDeployCommands(projectType, projectPath);
        return {
            name: projectName,
            path: projectPath,
            type: projectType,
            buildStrategy,
            buildCommands,
            deployCommands
        };
    }
    determineProjectType(projectPath) {
        const fs = require('fs');
        if (fs.existsSync(path_1.default.join(projectPath, 'package.json'))) {
            return 'nodejs';
        }
        if (fs.existsSync(path_1.default.join(projectPath, 'pom.xml'))) {
            return 'java';
        }
        if (fs.existsSync(path_1.default.join(projectPath, 'build.gradle')) || fs.existsSync(path_1.default.join(projectPath, 'build.gradle.kts'))) {
            return 'gradle';
        }
        if (fs.existsSync(path_1.default.join(projectPath, 'requirements.txt')) || fs.existsSync(path_1.default.join(projectPath, 'Pipfile'))) {
            return 'python';
        }
        if (fs.existsSync(path_1.default.join(projectPath, 'go.mod'))) {
            return 'go';
        }
        if (fs.existsSync(path_1.default.join(projectPath, 'Cargo.toml'))) {
            return 'rust';
        }
        if (fs.existsSync(path_1.default.join(projectPath, 'CMakeLists.txt'))) {
            return 'cpp';
        }
        if (fs.existsSync(path_1.default.join(projectPath, 'Configure'))) {
            return 'cpp';
        }
        if (fs.existsSync(path_1.default.join(projectPath, 'Dockerfile'))) {
            return 'docker';
        }
        return 'unknown';
    }
    hasProjectRootFiles(folderPath) {
        const fs = require('fs');
        if (folderPath.includes('/node_modules/') || folderPath.includes('\\.next\\') ||
            folderPath.includes('/.next/') || folderPath.includes('\\node_modules\\')) {
            return false;
        }
        const folderName = path_1.default.basename(folderPath);
        const excludedFolders = [
            'target', 'dist', 'build', '.git', '.idea', 'src',
            '.next', 'public', 'components', 'hooks', 'i18n', 'layout', 'middleware',
            'models', 'service', 'store', 'styles', 'types', 'utils', 'data', 'app'
        ];
        if (excludedFolders.includes(folderName)) {
            return false;
        }
        const projectFiles = [
            'package.json', 'pnpm-lock.yaml', 'yarn.lock', 'package-lock.json',
            'pom.xml', 'build.gradle', 'build.gradle.kts', 'gradlew',
            'requirements.txt', 'Pipfile', 'pyproject.toml',
            'go.mod', 'Cargo.toml', 'CMakeLists.txt', 'Makefile', 'Configure'
        ];
        return projectFiles.some(file => fs.existsSync(path_1.default.join(folderPath, file)));
    }
    getBuildStrategy(type) {
        const strategies = {
            'docker': 'docker-build',
            'java': 'maven-gradle',
            'python': 'pip-poetry',
            'nodejs': 'npm-yarn',
            'go': 'go-modules',
            'cpp': 'cmake-make'
        };
        return strategies[type] || 'unknown';
    }
    getBuildCommands(type, projectPath) {
        const commands = {
            'docker': [
                'docker build -t <image-name> .',
                'docker run -p <port>:<port> <image-name>'
            ],
            'java': [
                './mvnw clean package',
                'java -jar target/*.jar'
            ],
            'python': [
                'pip install -r requirements.txt',
                'python main.py'
            ],
            'nodejs': this.getNodejsBuildCommands(projectPath),
            'go': [
                'go mod tidy',
                'go run main.go'
            ],
            'cpp': this.getCppBuildCommands(projectPath)
        };
        return commands[type] || [];
    }
    getNodejsBuildCommands(projectPath) {
        var _a;
        if (!projectPath) {
            return ['npm install', 'npm start'];
        }
        const fs = require('fs');
        const packageJsonPath = path_1.default.join(projectPath, 'package.json');
        if (fs.existsSync(packageJsonPath)) {
            try {
                const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
                if (packageJson.dependencies && (packageJson.dependencies.next || ((_a = packageJson.devDependencies) === null || _a === void 0 ? void 0 : _a.next))) {
                    return [
                        'npm install',
                        'npm run build',
                        'npm start'
                    ];
                }
                if (packageJson.scripts && packageJson.scripts.build) {
                    return [
                        'npm install',
                        'npm run build',
                        'npm start'
                    ];
                }
            }
            catch (error) {
                console.warn(`Ошибка чтения package.json для ${projectPath}:`, error);
            }
        }
        return ['npm install', 'npm start'];
    }
    getCppBuildCommands(projectPath) {
        if (!projectPath) {
            return ['make'];
        }
        const fs = require('fs');
        if (fs.existsSync(path_1.default.join(projectPath, 'Configure'))) {
            return [
                './Configure',
                'make',
                'make test'
            ];
        }
        else if (fs.existsSync(path_1.default.join(projectPath, 'CMakeLists.txt'))) {
            return [
                'mkdir -p build && cd build',
                'cmake ..',
                'make'
            ];
        }
        else if (fs.existsSync(path_1.default.join(projectPath, 'Makefile'))) {
            return [
                'make',
                'make install'
            ];
        }
        return ['make'];
    }
    getDeployCommands(type, projectPath) {
        const commands = {
            'docker': [
                'docker-compose up -d',
                'echo "Docker service deployed successfully"'
            ],
            'java': [
                'docker build -t <image-name> .',
                'docker run -d -p 8080:8080 <image-name>'
            ],
            'python': [
                'docker build -t <image-name> .',
                'docker run -d -p 8080:8080 <image-name>'
            ],
            'nodejs': this.getNodejsDeployCommands(projectPath),
            'go': [
                'docker build -t <image-name> .',
                'docker run -d -p 8080:8080 <image-name>'
            ],
            'cpp': [
                'docker build -t <image-name> .',
                'docker run -d -p 8080:8080 <image-name>'
            ]
        };
        return commands[type] || [];
    }
    getNodejsDeployCommands(projectPath) {
        var _a;
        if (!projectPath) {
            return [
                'docker build -t <image-name> .',
                'docker run -d -p 8080:8080 <image-name>'
            ];
        }
        const fs = require('fs');
        const packageJsonPath = path_1.default.join(projectPath, 'package.json');
        if (fs.existsSync(packageJsonPath)) {
            try {
                const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
                if (packageJson.dependencies && (packageJson.dependencies.next || ((_a = packageJson.devDependencies) === null || _a === void 0 ? void 0 : _a.next))) {
                    return [
                        'npm install --production',
                        'npm run build',
                        'npm start'
                    ];
                }
            }
            catch (error) {
                console.warn(`Ошибка чтения package.json для ${projectPath}:`, error);
            }
        }
        return [
            'docker build -t <image-name> .',
            'docker run -d -p 8080:8080 <image-name>'
        ];
    }
    generateSummary() {
        const byType = {};
        for (const project of this.projects) {
            byType[project.type] = (byType[project.type] || 0) + 1;
        }
        return {
            total: this.projects.length,
            byType
        };
    }
}
exports.ProjectCollector = ProjectCollector;
