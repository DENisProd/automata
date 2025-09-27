"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SSHDeployer = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const ssh_connection_1 = require("./modules/ssh-connection");
const file_uploader_1 = require("./modules/file-uploader");
const command_executor_1 = require("./modules/command-executor");
const docker_manager_1 = require("./modules/docker-manager");
const dependency_manager_1 = require("./modules/dependency-manager");
class SSHDeployer {
    constructor(config) {
        this.config = config;
        this.sshManager = new ssh_connection_1.SSHConnectionManager(config);
        this.fileUploader = new file_uploader_1.FileUploader();
        this.commandExecutor = new command_executor_1.CommandExecutor();
        this.dockerManager = new docker_manager_1.DockerManager();
        this.dependencyManager = new dependency_manager_1.DependencyManager();
    }
    /**
     * Основной метод развертывания
     */
    deploy(projects) {
        return __awaiter(this, void 0, void 0, function* () {
            console.log(`🚀 Начинаем развертывание ${(projects === null || projects === void 0 ? void 0 : projects.length) || 0} проектов...`);
            const results = [];
            // Проверяем, что есть проекты для развертывания
            if (!projects || projects.length === 0) {
                console.log(`⚠️ Нет проектов для развертывания`);
                return [{
                        project: 'system',
                        success: false,
                        message: 'Нет проектов для развертывания',
                        logs: ['Нет проектов для развертывания']
                    }];
            }
            // Определяем стратегию развертывания
            const strategy = this.determineDeploymentStrategy(projects);
            console.log(`📋 Стратегия развертывания: ${strategy.type}`);
            switch (strategy.type) {
                case 'microservices':
                    const microservicesResult = yield this.deployMicroservices(strategy.projects);
                    results.push(microservicesResult);
                    break;
                case 'gradle-monolith':
                    const gradleResult = yield this.deployGradleMonolith(strategy.projects[0]);
                    results.push(gradleResult);
                    break;
                default:
                    // Развертываем каждый проект отдельно
                    for (const project of projects) {
                        const result = yield this.deployProject(project);
                        results.push(result);
                    }
                    break;
            }
            return results;
        });
    }
    /**
     * Определяет стратегию развертывания
     */
    determineDeploymentStrategy(projects) {
        console.log(`🔍 Определяем стратегию развертывания...`);
        // Проверяем, что есть проекты для развертывания
        if (!projects || projects.length === 0) {
            console.log(`⚠️ Нет проектов для развертывания`);
            return {
                type: 'individual',
                projects: []
            };
        }
        // 1. ПРИОРИТЕТ 1: Ищем docker-compose.yml в корневой папке
        const rootPath = path.dirname(projects[0].path);
        const rootComposePath = path.join(rootPath, 'docker-compose.yml');
        const hasRootDockerCompose = fs.existsSync(rootComposePath);
        console.log(`🔍 Проверяем корневой docker-compose.yml: ${rootComposePath} - ${hasRootDockerCompose ? 'найден' : 'не найден'}`);
        if (hasRootDockerCompose) {
            try {
                const composeContent = fs.readFileSync(rootComposePath, 'utf8');
                const serviceMatches = composeContent.match(/^\s+(\w+):\s*$/gm);
                const serviceCount = serviceMatches ? serviceMatches.length : 0;
                console.log(`📊 Найдено сервисов в docker-compose.yml: ${serviceCount}`);
                if (serviceCount > 1) {
                    console.log(`🐳 Обнаружены микросервисы в корневом docker-compose.yml`);
                    return {
                        type: 'microservices',
                        projects: projects
                    };
                }
            }
            catch (error) {
                console.log(`❌ Ошибка чтения docker-compose.yml: ${error}`);
            }
        }
        // 2. ПРИОРИТЕТ 2: Проверяем Gradle монолит
        const gradleProjects = projects.filter(p => p.type === 'gradle');
        if (gradleProjects.length === 1) {
            console.log(`🔨 Обнаружен Gradle монолит: ${gradleProjects[0].name}`);
            return {
                type: 'gradle-monolith',
                projects: gradleProjects
            };
        }
        // 3. По умолчанию: индивидуальное развертывание
        console.log(`📦 Используем индивидуальное развертывание для ${projects.length} проектов`);
        return {
            type: 'individual',
            projects: projects
        };
    }
    /**
     * Развертывает микросервисы
     */
    deployMicroservices(projects) {
        return __awaiter(this, void 0, void 0, function* () {
            console.log(`🐳 Развертываем микросервисы (${projects.length} проектов)...`);
            const logs = [];
            const mainProject = projects[0];
            const remotePath = `/opt/microservices`;
            try {
                // Создаем SSH соединение
                const conn = yield this.sshManager.createConnection();
                logs.push('SSH соединение установлено для микросервисов');
                console.log(`🔗 SSH подключение установлено для микросервисов`);
                // Проверяем и устанавливаем зависимости
                console.log("🔍 Проверка и установка необходимых программ...");
                const requiredPrograms = this.dependencyManager.getRequiredPrograms(projects);
                const installCommands = this.dependencyManager.getInstallCommands(requiredPrograms, projects);
                yield new Promise((resolve, reject) => {
                    this.commandExecutor.executeSystemSetupKeepAlive(conn, installCommands, logs, () => {
                        console.log("✅ Система готова к развертыванию");
                        resolve();
                    });
                });
                // Создаем папку для микросервисов
                yield this.sshManager.executeCommand(conn, `mkdir -p ${remotePath}`);
                console.log(`✅ Папка создана для микросервисов`);
                // Загружаем исходники всех проектов
                const sftp = yield this.sshManager.createSFTPConnection(conn);
                yield this.fileUploader.uploadAllProjectSources(sftp, projects, remotePath, logs, () => { });
                // Запускаем docker-compose
                yield this.dockerManager.executeDockerCompose(conn, mainProject, remotePath, logs, () => { });
                // Закрываем соединения
                this.sshManager.closeConnection(conn);
                return {
                    project: 'microservices',
                    success: true,
                    message: 'Микросервисы развернуты успешно',
                    logs
                };
            }
            catch (error) {
                console.error(`❌ Ошибка развертывания микросервисов: ${error}`);
                return {
                    project: 'microservices',
                    success: false,
                    message: `Ошибка развертывания микросервисов: ${error}`,
                    logs
                };
            }
        });
    }
    /**
     * Развертывает Gradle монолит
     */
    deployGradleMonolith(project) {
        return __awaiter(this, void 0, void 0, function* () {
            console.log(`🔨 Развертываем Gradle монолит: ${project.name}`);
            const logs = [];
            const remotePath = `/opt/${project.name}`;
            try {
                // Создаем SSH соединение
                const conn = yield this.sshManager.createConnection();
                logs.push('SSH соединение установлено для Gradle монолита');
                console.log(`🔗 SSH подключение установлено для ${project.name}`);
                // Проверяем и устанавливаем зависимости
                console.log("🔍 Проверка и установка необходимых программ...");
                const requiredPrograms = this.dependencyManager.getRequiredPrograms([project]);
                const installCommands = this.dependencyManager.getInstallCommands(requiredPrograms, [project]);
                yield new Promise((resolve, reject) => {
                    this.commandExecutor.executeSystemSetupKeepAlive(conn, installCommands, logs, () => {
                        console.log("✅ Система готова к развертыванию");
                        resolve();
                    });
                });
                // Создаем папку для проекта
                yield this.sshManager.executeCommand(conn, `mkdir -p ${remotePath}`);
                console.log(`✅ Папка создана для ${project.name}`);
                // Загружаем исходники проекта
                const sftp = yield this.sshManager.createSFTPConnection(conn);
                yield this.fileUploader.uploadAllProjectSources(sftp, [project], remotePath, logs, () => { });
                // Выполняем Gradle команды - сначала проверяем наличие gradlew
                const gradleCommands = [
                    'chmod +x gradlew 2>/dev/null || echo "gradlew not found, using system gradle"',
                    'echo "Проверяем наличие build.gradle..."',
                    'if [ -f build.gradle ] || [ -f build.gradle.kts ]; then echo "build.gradle найден"; else echo "⚠️ build.gradle не найден"; fi',
                    'echo "Проверяем Java версию..."',
                    'java -version',
                    'if [ -f gradlew ]; then ./gradlew clean build; else gradle clean build; fi',
                    'if [ -f gradlew ]; then ./gradlew bootRun; else gradle bootRun; fi'
                ];
                yield new Promise((resolve, reject) => {
                    this.commandExecutor.executeDeployCommands(conn, project, remotePath, gradleCommands, logs, resolve);
                });
                // Закрываем соединения
                this.sshManager.closeConnection(conn);
                return {
                    project: project.name,
                    success: true,
                    message: 'Gradle монолит развернут успешно',
                    logs
                };
            }
            catch (error) {
                console.error(`❌ Ошибка развертывания Gradle монолита: ${error}`);
                return {
                    project: project.name,
                    success: false,
                    message: `Ошибка развертывания Gradle монолита: ${error}`,
                    logs
                };
            }
        });
    }
    /**
     * Развертывает отдельный проект
     */
    deployProject(project) {
        return __awaiter(this, void 0, void 0, function* () {
            console.log(`📦 Развертываем проект: ${project.name} (${project.type})`);
            const logs = [];
            const remotePath = `/opt/${project.name}`;
            try {
                // Создаем SSH соединение
                const conn = yield this.sshManager.createConnection();
                logs.push(`SSH соединение установлено для ${project.name}`);
                console.log(`🔗 SSH подключение установлено для ${project.name}`);
                // Проверяем и устанавливаем зависимости
                console.log("🔍 Проверка и установка необходимых программ...");
                const requiredPrograms = this.dependencyManager.getRequiredPrograms([project]);
                const installCommands = this.dependencyManager.getInstallCommands(requiredPrograms, [project]);
                yield new Promise((resolve, reject) => {
                    this.commandExecutor.executeSystemSetup(conn, installCommands, logs, resolve);
                });
                // Создаем папку для проекта
                yield this.sshManager.executeCommand(conn, `mkdir -p ${remotePath}`);
                console.log(`✅ Папка создана для ${project.name}`);
                // Загружаем исходники проекта
                const sftp = yield this.sshManager.createSFTPConnection(conn);
                yield this.fileUploader.uploadAllProjectSources(sftp, [project], remotePath, logs, () => { });
                // Определяем команды развертывания
                const deployCommands = this.getDeployCommands(project);
                // Выполняем команды развертывания
                yield new Promise((resolve, reject) => {
                    this.commandExecutor.executeDeployCommands(conn, project, remotePath, deployCommands, logs, resolve);
                });
                // Закрываем соединения
                this.sshManager.closeConnection(conn);
                return {
                    project: project.name,
                    success: true,
                    message: 'Проект развернут успешно',
                    logs
                };
            }
            catch (error) {
                console.error(`❌ Ошибка развертывания проекта ${project.name}: ${error}`);
                return {
                    project: project.name,
                    success: false,
                    message: `Ошибка развертывания проекта: ${error}`,
                    logs
                };
            }
        });
    }
    /**
     * Получает команды развертывания для проекта
     */
    getDeployCommands(project) {
        switch (project.type) {
            case 'nodejs':
                return this.commandExecutor.getNodejsDeployCommands(project);
            case 'java':
                return [
                    'mvn clean package -DskipTests',
                    'mvn clean package -pl !quarkus/dist,!testsuite/integration-arquillian/servers/auth-server/services,!testsuite/integration-arquillian/servers/auth-server/undertow,!testsuite/integration-arquillian/servers/auth-server/quarkus,!testsuite/integration-arquillian/servers/app-server/app-server-spi,!testsuite/integration-arquillian/servers/cache-server/infinispan,!testsuite/integration-arquillian/servers/cache-server/legacy -DskipTests',
                    'java -jar target/*.jar'
                ];
            case 'gradle':
                return [
                    'chmod +x gradlew 2>/dev/null || echo "gradlew not found, using system gradle"',
                    'echo "Проверяем наличие build.gradle..."',
                    'if [ -f build.gradle ] || [ -f build.gradle.kts ]; then echo "build.gradle найден"; else echo "⚠️ build.gradle не найден"; fi',
                    'echo "Проверяем Java версию..."',
                    'java -version',
                    'if [ -f gradlew ]; then ./gradlew clean build; else gradle clean build; fi',
                    'if [ -f gradlew ]; then ./gradlew bootRun; else gradle bootRun; fi'
                ];
            case 'python':
                return ['pip install -r requirements.txt', 'python app.py'];
            case 'go':
                return ['go build', './app'];
            case 'cpp':
                return ['make', './app'];
            case 'rust':
                return ['cargo build --release', './target/release/app'];
            default:
                return ['echo "Unknown project type"'];
        }
    }
    /**
     * Проверяет и устанавливает зависимости
     */
    checkAndInstallDependencies(projects) {
        return __awaiter(this, void 0, void 0, function* () {
            console.log(`🔍 Проверяем зависимости для ${projects.length} проектов...`);
            const logs = [];
            try {
                // Создаем SSH соединение
                const conn = yield this.sshManager.createConnection();
                logs.push('SSH соединение установлено для проверки зависимостей');
                // Определяем необходимые программы
                const requiredPrograms = this.dependencyManager.getRequiredPrograms(projects);
                const installCommands = this.dependencyManager.getInstallCommands(requiredPrograms, projects);
                // Выполняем проверку и установку
                yield new Promise((resolve, reject) => {
                    this.commandExecutor.executeSystemSetup(conn, installCommands, logs, resolve);
                });
                // Закрываем соединение
                this.sshManager.closeConnection(conn);
                return {
                    project: 'system',
                    success: true,
                    message: 'Зависимости проверены и установлены',
                    logs
                };
            }
            catch (error) {
                console.error(`❌ Ошибка проверки зависимостей: ${error}`);
                return {
                    project: 'system',
                    success: false,
                    message: `Ошибка проверки зависимостей: ${error}`,
                    logs
                };
            }
        });
    }
}
exports.SSHDeployer = SSHDeployer;
