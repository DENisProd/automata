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
exports.SSHDeployer = void 0;
const ssh2_1 = require("ssh2");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
class SSHDeployer {
    constructor(config) {
        this.config = config;
    }
    deployProjects(projects) {
        return __awaiter(this, void 0, void 0, function* () {
            const results = [];
            // Автоматическое определение стратегии развертывания
            const deploymentStrategy = this.determineDeploymentStrategy(projects);
            console.log(`🎯 Выбранная стратегия развертывания: ${deploymentStrategy.type}`);
            console.log(`📊 Проекты для развертывания: ${deploymentStrategy.projects.map(p => p.name).join(', ')}`);
            if (deploymentStrategy.type === 'microservices') {
                console.log(`🐳 Развертываем ${deploymentStrategy.projects.length} микросервисов вместе...`);
                // Используем одно SSH соединение для всех операций
                const result = yield this.deployMicroservicesWithDependencies(deploymentStrategy.projects);
                results.push(result);
            }
            else if (deploymentStrategy.type === 'docker-containers') {
                console.log(`🐳 Развертываем ${deploymentStrategy.projects.length} Docker контейнеров...`);
                // Сначала проверяем и устанавливаем необходимые программы
                console.log("🔍 Проверка и установка необходимых программ...");
                const systemCheckResult = yield this.checkAndInstallDependencies(deploymentStrategy.projects);
                if (!systemCheckResult.success) {
                    console.log(`❌ Ошибка подготовки системы: ${systemCheckResult.message}`);
                    return [systemCheckResult];
                }
                console.log("✅ Система готова к развертыванию");
                // Развертываем каждый Docker проект отдельно
                for (const project of deploymentStrategy.projects) {
                    try {
                        console.log(`\n🚀 Развертывание ${project.name}...`);
                        const result = yield this.deployProject(project);
                        results.push(result);
                        if (result.success) {
                            console.log(`✅ ${project.name} успешно развернут`);
                        }
                        else {
                            console.log(`❌ Ошибка развертывания ${project.name}: ${result.message}`);
                        }
                    }
                    catch (error) {
                        results.push({
                            project: project.name,
                            success: false,
                            message: `Критическая ошибка: ${error}`,
                            logs: []
                        });
                    }
                }
            }
            else if (deploymentStrategy.type === 'gradle-monolith') {
                console.log(`🔧 Развертываем Gradle монолит...`);
                // Сначала проверяем и устанавливаем необходимые программы
                console.log("🔍 Проверка и установка необходимых программ...");
                const systemCheckResult = yield this.checkAndInstallDependencies(deploymentStrategy.projects);
                if (!systemCheckResult.success) {
                    console.log(`❌ Ошибка подготовки системы: ${systemCheckResult.message}`);
                    return [systemCheckResult];
                }
                console.log("✅ Система готова к развертыванию");
                // Развертываем Gradle проект
                try {
                    console.log(`\n🚀 Развертывание Gradle проекта...`);
                    const result = yield this.deployGradleMonolith(deploymentStrategy.projects[0]);
                    results.push(result);
                    if (result.success) {
                        console.log(`✅ Gradle проект успешно развернут`);
                    }
                    else {
                        console.log(`❌ Ошибка развертывания Gradle проекта: ${result.message}`);
                    }
                }
                catch (error) {
                    results.push({
                        project: deploymentStrategy.projects[0].name,
                        success: false,
                        message: `Критическая ошибка: ${error}`,
                        logs: []
                    });
                }
            }
            else {
                console.log(`🔧 Развертываем ${deploymentStrategy.projects.length} проектов через Makefile...`);
                // Сначала проверяем и устанавливаем необходимые программы
                console.log("🔍 Проверка и установка необходимых программ...");
                const systemCheckResult = yield this.checkAndInstallDependencies(deploymentStrategy.projects);
                if (!systemCheckResult.success) {
                    console.log(`❌ Ошибка подготовки системы: ${systemCheckResult.message}`);
                    return [systemCheckResult];
                }
                console.log("✅ Система готова к развертыванию");
                // Развертываем каждый проект отдельно
                for (const project of deploymentStrategy.projects) {
                    try {
                        console.log(`\n🚀 Развертывание ${project.name}...`);
                        const result = yield this.deployProject(project);
                        results.push(result);
                        if (result.success) {
                            console.log(`✅ ${project.name} успешно развернут`);
                        }
                        else {
                            console.log(`❌ Ошибка развертывания ${project.name}: ${result.message}`);
                        }
                    }
                    catch (error) {
                        results.push({
                            project: project.name,
                            success: false,
                            message: `Критическая ошибка: ${error}`,
                            logs: []
                        });
                    }
                }
            }
            return results;
        });
    }
    determineDeploymentStrategy(projects) {
        console.log(`🔍 Определяем стратегию развертывания...`);
        // 1. ПРИОРИТЕТ 1: Ищем docker-compose.yml в корневой папке
        const rootPath = path_1.default.dirname(projects[0].path);
        const rootComposePath = path_1.default.join(rootPath, 'docker-compose.yml');
        const hasRootDockerCompose = fs_1.default.existsSync(rootComposePath);
        console.log(`🔍 Проверяем корневой docker-compose.yml: ${rootComposePath} - ${hasRootDockerCompose ? 'найден' : 'не найден'}`);
        if (hasRootDockerCompose) {
            try {
                const composeContent = fs_1.default.readFileSync(rootComposePath, 'utf8');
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
        // 2. ПРИОРИТЕТ 2: Ищем отдельные Dockerfile в проектах
        const dockerProjects = projects.filter(p => {
            const dockerfilePath = path_1.default.join(p.path, 'Dockerfile');
            const exists = fs_1.default.existsSync(dockerfilePath);
            console.log(`🔍 Проверяем Dockerfile для ${p.name}: ${dockerfilePath} - ${exists ? 'найден' : 'не найден'}`);
            return exists;
        });
        if (dockerProjects.length > 0) {
            console.log(`🐳 Обнаружены ${dockerProjects.length} проектов с Dockerfile`);
            return {
                type: 'docker-containers',
                projects: dockerProjects
            };
        }
        // 3. ПРИОРИТЕТ 3: Проверяем, является ли это Gradle проектом с множеством модулей
        const rootGradlePath = path_1.default.join(rootPath, 'build.gradle');
        const rootGradleWrapperPath = path_1.default.join(rootPath, 'gradlew');
        const hasRootGradle = fs_1.default.existsSync(rootGradlePath) || fs_1.default.existsSync(rootGradleWrapperPath);
        console.log(`🔍 Проверяем Gradle файлы:`);
        console.log(`  - build.gradle: ${rootGradlePath} - ${fs_1.default.existsSync(rootGradlePath) ? 'найден' : 'не найден'}`);
        console.log(`  - gradlew: ${rootGradleWrapperPath} - ${fs_1.default.existsSync(rootGradleWrapperPath) ? 'найден' : 'не найден'}`);
        console.log(`  - hasRootGradle: ${hasRootGradle}`);
        // Также проверяем, есть ли проекты с buildStrategy: 'java-gradle' или 'maven-gradle'
        const hasGradleProjects = projects.some(p => p.buildStrategy === 'java-gradle' || p.buildStrategy === 'maven-gradle');
        console.log(`🔍 Проекты с buildStrategy 'java-gradle': ${projects.filter(p => p.buildStrategy === 'java-gradle').length}`);
        console.log(`🔍 Проекты с buildStrategy 'maven-gradle': ${projects.filter(p => p.buildStrategy === 'maven-gradle').length}`);
        console.log(`🔍 Общее количество проектов: ${projects.length}`);
        if ((hasRootGradle || hasGradleProjects) && projects.length > 5) {
            console.log(`🔧 Обнаружен Gradle проект с ${projects.length} модулями - развертываем как единое целое`);
            return {
                type: 'gradle-monolith',
                projects: [projects[0]] // Берем только корневой проект
            };
        }
        // 4. ПРИОРИТЕТ 4: Обычное развертывание через Makefile
        console.log(`🔧 Используем обычное развертывание через Makefile`);
        return {
            type: 'makefile',
            projects: projects
        };
    }
    deployGradleMonolith(project) {
        return __awaiter(this, void 0, void 0, function* () {
            return new Promise((resolve) => {
                const conn = new ssh2_1.Client();
                const logs = [];
                console.log(`🔌 Подключение к ${this.config.host}...`);
                // Добавляем таймаут для SSH подключения (30 секунд)
                const connectionTimeout = setTimeout(() => {
                    console.log(`⏰ Таймаут SSH подключения для Gradle проекта (30 секунд)`);
                    conn.end();
                    resolve({
                        project: project.name,
                        success: false,
                        message: 'Таймаут SSH подключения',
                        logs: logs
                    });
                }, 30 * 1000);
                conn.on('ready', () => {
                    clearTimeout(connectionTimeout);
                    console.log(`🔗 SSH подключение установлено для Gradle проекта`);
                    // Определяем путь для развертывания
                    const remotePath = `${this.config.deployPath}/${project.name}`;
                    console.log(`📁 Путь для развертывания: ${remotePath}`);
                    // Создаем папку для проекта
                    console.log(`📁 Создаем папку: ${remotePath}`);
                    conn.exec(`mkdir -p ${remotePath}`, (err, stream) => {
                        if (err) {
                            console.log(`❌ Ошибка создания папки: ${err.message}`);
                            resolve({
                                project: project.name,
                                success: false,
                                message: `Ошибка создания папки: ${err.message}`,
                                logs
                            });
                            return;
                        }
                        stream.on('close', (code) => {
                            console.log(`✅ Папка создана для Gradle проекта (код: ${code})`);
                            // Загружаем весь проект
                            console.log(`📁 Начинаем загрузку Gradle проекта...`);
                            this.uploadGradleProject(conn, project, remotePath, logs, () => {
                                // Собираем проект
                                console.log(`🔨 Начинаем сборку Gradle проекта...`);
                                this.buildGradleProject(conn, project, remotePath, logs, () => {
                                    conn.end();
                                    resolve({
                                        project: project.name,
                                        success: true,
                                        message: 'Gradle проект успешно развернут',
                                        logs: logs
                                    });
                                });
                            });
                        });
                        stream.on('data', (data) => {
                            const output = data.toString();
                            console.log(`📁 mkdir: ${output.trim()}`);
                            logs.push(output);
                        });
                    });
                });
                conn.on('error', (err) => {
                    clearTimeout(connectionTimeout);
                    console.log(`❌ Ошибка SSH подключения: ${err.message}`);
                    resolve({
                        project: project.name,
                        success: false,
                        message: `Ошибка SSH подключения: ${err.message}`,
                        logs: logs
                    });
                });
                console.log(`🔌 Подключаемся к ${this.config.host}:${this.config.port} как ${this.config.username}`);
                conn.connect({
                    host: this.config.host,
                    port: this.config.port,
                    username: this.config.username,
                    password: this.config.password,
                    readyTimeout: 20000, // 20 секунд таймаут для подключения
                    keepaliveInterval: 10000 // keepalive каждые 10 секунд
                });
            });
        });
    }
    deployMicroservicesWithDependencies(projects) {
        return __awaiter(this, void 0, void 0, function* () {
            return new Promise((resolve) => {
                const conn = new ssh2_1.Client();
                const logs = [];
                // Используем первый проект как основу для развертывания
                const mainProject = projects[0];
                const remotePath = path_1.default.join(this.config.deployPath, 'microservices');
                console.log(`🐳 Развертывание микросервисов в ${remotePath}...`);
                conn.on('ready', () => {
                    logs.push('SSH соединение установлено для микросервисов');
                    console.log(`🔗 SSH подключение установлено для микросервисов`);
                    // Сначала проверяем и устанавливаем зависимости
                    console.log("🔍 Проверка и установка необходимых программ...");
                    const requiredPrograms = this.getRequiredPrograms(projects);
                    const installCommands = this.getInstallCommands(requiredPrograms, projects);
                    this.executeSystemSetupKeepAlive(conn, installCommands, logs, () => {
                        console.log("✅ Система готова к развертыванию");
                        // Создаем папку для микросервисов
                        conn.exec(`mkdir -p ${remotePath}`, (err, stream) => {
                            if (err) {
                                resolve({
                                    project: 'microservices',
                                    success: false,
                                    message: `Ошибка создания папки: ${err.message}`,
                                    logs
                                });
                                return;
                            }
                            stream.on('close', () => {
                                console.log(`✅ Папка создана для микросервисов`);
                                // Загружаем сгенерированный docker-compose.yml и исходники всех проектов
                                console.log(`📦 Загружаем docker-compose.yml и исходники для микросервисов`);
                                this.uploadAllProjectSources(conn, projects, remotePath, logs, () => {
                                    // Запускаем docker-compose
                                    this.runDockerCompose(conn, mainProject, remotePath, logs, resolve);
                                });
                            });
                        });
                    });
                });
                conn.on('error', (err) => {
                    resolve({
                        project: 'microservices',
                        success: false,
                        message: `Ошибка SSH соединения: ${err.message}`,
                        logs
                    });
                });
                // Подключаемся к серверу
                const connectOptions = {
                    host: this.config.host,
                    port: this.config.port,
                    username: this.config.username,
                    password: this.config.password
                };
                console.log(`🔌 Подключение к ${this.config.host}...`);
                conn.connect(connectOptions);
            });
        });
    }
    deployMicroservices(projects) {
        return __awaiter(this, void 0, void 0, function* () {
            return new Promise((resolve) => {
                const conn = new ssh2_1.Client();
                const logs = [];
                // Используем первый проект как основу для развертывания
                const mainProject = projects[0];
                const remotePath = path_1.default.join(this.config.deployPath, 'microservices');
                console.log(`🐳 Развертывание микросервисов в ${remotePath}...`);
                conn.on('ready', () => {
                    logs.push('SSH соединение установлено для микросервисов');
                    console.log(`🔗 SSH подключение установлено для микросервисов`);
                    // Создаем папку для микросервисов
                    conn.exec(`mkdir -p ${remotePath}`, (err, stream) => {
                        if (err) {
                            resolve({
                                project: 'microservices',
                                success: false,
                                message: `Ошибка создания папки: ${err.message}`,
                                logs
                            });
                            return;
                        }
                        stream.on('close', () => {
                            console.log(`✅ Папка создана для микросервисов`);
                            // Загружаем сгенерированный docker-compose.yml и исходники всех проектов
                            console.log(`📦 Загружаем docker-compose.yml и исходники для микросервисов`);
                            this.uploadAllProjectSources(conn, projects, remotePath, logs, () => {
                                // Запускаем docker-compose
                                this.runDockerCompose(conn, mainProject, remotePath, logs, resolve);
                            });
                        });
                    });
                });
                conn.on('error', (err) => {
                    resolve({
                        project: 'microservices',
                        success: false,
                        message: `Ошибка SSH соединения: ${err.message}`,
                        logs
                    });
                });
                // Подключаемся к серверу
                const connectOptions = {
                    host: this.config.host,
                    port: this.config.port,
                    username: this.config.username,
                    password: this.config.password
                };
                console.log(`🔌 Подключение к ${this.config.host}...`);
                conn.connect(connectOptions);
            });
        });
    }
    deployProject(project) {
        return __awaiter(this, void 0, void 0, function* () {
            return new Promise((resolve) => {
                const conn = new ssh2_1.Client();
                const logs = [];
                // Добавляем таймаут для всего процесса развертывания
                const deploymentTimeout = setTimeout(() => {
                    conn.end();
                    resolve({
                        project: project.name,
                        success: false,
                        message: 'Таймаут развертывания (20 минут)',
                        logs
                    });
                }, 20 * 60 * 1000); // 20 минут
                conn.on('ready', () => {
                    logs.push('SSH соединение установлено');
                    console.log(`🔗 SSH подключение установлено для ${project.name}`);
                    // Создаем папку для проекта на сервере
                    const remoteProjectPath = path_1.default.join(this.config.deployPath, project.name);
                    console.log(`📁 Проверка папки: ${remoteProjectPath}`);
                    // Сначала проверяем, существует ли папка
                    console.log(`🔍 Проверяем существование папки...`);
                    conn.exec(`test -d ${remoteProjectPath} && echo "exists" || echo "not_exists"`, (err, stream) => {
                        if (err) {
                            clearTimeout(deploymentTimeout);
                            resolve({
                                project: project.name,
                                success: false,
                                message: `Ошибка проверки папки: ${err.message}`,
                                logs
                            });
                            return;
                        }
                        let folderExists = false;
                        stream.on('data', (data) => {
                            const output = data.toString();
                            logs.push(output);
                            console.log(`📋 Результат проверки: ${output.trim()}`);
                            if (output.includes('exists')) {
                                folderExists = true;
                            }
                        });
                        stream.on('close', () => {
                            if (folderExists) {
                                console.log(`📁 Папка уже существует: ${remoteProjectPath}`);
                                console.log(`🗑️ Очистка существующей папки...`);
                                // Очищаем существующую папку
                                console.log(`🧹 Выполняем: rm -rf ${remoteProjectPath}/*`);
                                conn.exec(`rm -rf ${remoteProjectPath}/*`, (err, stream) => {
                                    if (err) {
                                        console.log(`⚠️ Предупреждение при очистке: ${err.message}`);
                                    }
                                    stream.on('data', (data) => {
                                        const output = data.toString();
                                        logs.push(output);
                                        if (output.trim()) {
                                            console.log(`🧹 Очистка: ${output.trim()}`);
                                        }
                                    });
                                    stream.on('close', () => {
                                        console.log(`✅ Папка очищена для ${project.name}`);
                                        // Загружаем файлы проекта
                                        this.uploadProjectFiles(conn, project, remoteProjectPath, logs, (result) => {
                                            clearTimeout(deploymentTimeout);
                                            resolve(result);
                                        });
                                    });
                                });
                            }
                            else {
                                console.log(`📁 Папка не существует, создаем новую: ${remoteProjectPath}`);
                                // Создаем новую папку
                                console.log(`📁 Выполняем: mkdir -p ${remoteProjectPath}`);
                                conn.exec(`mkdir -p ${remoteProjectPath}`, (err, stream) => {
                                    if (err) {
                                        clearTimeout(deploymentTimeout);
                                        resolve({
                                            project: project.name,
                                            success: false,
                                            message: `Ошибка создания папки: ${err.message}`,
                                            logs
                                        });
                                        return;
                                    }
                                    stream.on('data', (data) => {
                                        const output = data.toString();
                                        logs.push(output);
                                        if (output.trim()) {
                                            console.log(`📁 Создание: ${output.trim()}`);
                                        }
                                    });
                                    stream.on('close', () => {
                                        console.log(`✅ Папка создана для ${project.name}`);
                                        // Загружаем файлы проекта
                                        this.uploadProjectFiles(conn, project, remoteProjectPath, logs, (result) => {
                                            clearTimeout(deploymentTimeout);
                                            resolve(result);
                                        });
                                    });
                                });
                            }
                        });
                    });
                });
                conn.on('error', (err) => {
                    clearTimeout(deploymentTimeout);
                    resolve({
                        project: project.name,
                        success: false,
                        message: `Ошибка SSH соединения: ${err.message}`,
                        logs
                    });
                });
                // Подключаемся к серверу
                const connectOptions = {
                    host: this.config.host,
                    port: this.config.port,
                    username: this.config.username,
                    password: this.config.password
                };
                console.log(`🔌 Подключение к ${this.config.host}...`);
                conn.connect(connectOptions);
            });
        });
    }
    uploadProjectFiles(conn, project, remotePath, logs, resolve) {
        logs.push(`Загрузка файлов проекта ${project.name}...`);
        console.log(`📁 Загрузка файлов для ${project.name}...`);
        // Добавляем таймаут для SFTP операций
        const sftpTimeout = setTimeout(() => {
            resolve({
                project: project.name,
                success: false,
                message: 'Таймаут загрузки файлов (10 минут)',
                logs
            });
        }, 10 * 60 * 1000); // 10 минут
        conn.sftp((err, sftp) => {
            if (err) {
                clearTimeout(sftpTimeout);
                resolve({
                    project: project.name,
                    success: false,
                    message: `Ошибка SFTP: ${err.message}`,
                    logs
                });
                return;
            }
            console.log(`🔗 SFTP соединение установлено для ${project.name}`);
            // Проверяем, есть ли Dockerfile в исходном проекте
            const projectDockerfilePath = path_1.default.join(project.path, 'Dockerfile');
            const buildScriptsPath = path_1.default.join(process.cwd(), 'build-scripts');
            const dockerComposePath = path_1.default.join(buildScriptsPath, 'docker-compose.yml');
            if (fs_1.default.existsSync(projectDockerfilePath)) {
                console.log(`🐳 Найден Dockerfile в проекте ${project.name}, используем Docker`);
                // Сначала загружаем исходники
                this.uploadProjectSourceFiles(conn, project, remotePath, logs, () => {
                    // Создаем docker-compose.yml для проекта
                    this.createDockerComposeForProject(sftp, project, remotePath, logs, () => {
                        clearTimeout(sftpTimeout);
                        console.log(`✅ Загрузка файлов завершена для ${project.name}`);
                        this.runDeployment(conn, project, remotePath, logs, resolve);
                    });
                });
            }
            else if (fs_1.default.existsSync(dockerComposePath)) {
                console.log(`🐳 Найден docker-compose.yml в build-scripts для ${project.name}, загружаем исходники`);
                // Сначала загружаем исходники
                this.uploadProjectSourceFiles(conn, project, remotePath, logs, () => {
                    // Затем загружаем сгенерированный docker-compose.yml
                    const remoteDockerComposePath = path_1.default.join(remotePath, 'docker-compose.yml');
                    sftp.fastPut(dockerComposePath, remoteDockerComposePath, (err) => {
                        if (err) {
                            logs.push(`Ошибка загрузки docker-compose.yml: ${err.message}`);
                        }
                        else {
                            logs.push('docker-compose.yml загружен');
                            console.log(`✅ docker-compose.yml загружен для ${project.name}`);
                        }
                        clearTimeout(sftpTimeout);
                        console.log(`✅ Загрузка файлов завершена для ${project.name}`);
                        this.runDeployment(conn, project, remotePath, logs, resolve);
                    });
                });
            }
            else {
                // Если нет локального docker-compose.yml, используем стандартные средства
                console.log(`⚠️ Docker-compose не найден локально для ${project.name}, используем стандартные средства`);
                this.uploadProjectSource(sftp, project, remotePath, logs, () => {
                    clearTimeout(sftpTimeout);
                    console.log(`✅ Загрузка файлов завершена для ${project.name}`);
                    this.runDeployment(conn, project, remotePath, logs, resolve);
                });
            }
        });
    }
    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
    uploadAllProjectSources(conn, projects, remotePath, logs, callback) {
        console.log(`📁 Загрузка исходников для ${projects.length} микросервисов...`);
        let uploadedCount = 0;
        const totalProjects = projects.length;
        for (const project of projects) {
            const projectRemotePath = path_1.default.join(remotePath, project.name);
            // Создаем папку для каждого микросервиса
            conn.exec(`mkdir -p ${projectRemotePath}`, (err, stream) => {
                if (err) {
                    console.log(`⚠️ Ошибка создания папки для ${project.name}: ${err.message}`);
                }
                stream.on('close', () => {
                    // Загружаем файлы проекта
                    this.uploadProjectSourceFiles(conn, project, projectRemotePath, logs, () => {
                        uploadedCount++;
                        console.log(`✅ Исходники загружены для ${project.name} (${uploadedCount}/${totalProjects})`);
                        if (uploadedCount === totalProjects) {
                            console.log(`✅ Все исходники микросервисов загружены`);
                            callback();
                        }
                    });
                });
            });
        }
    }
    uploadProjectSourceFiles(conn, project, remotePath, logs, callback) {
        // Загружаем основные файлы проекта
        const projectFiles = ['pom.xml', 'package.json', 'requirements.txt', 'go.mod', 'Dockerfile', 'CMakeLists.txt'];
        let uploadedCount = 0;
        let totalFiles = 0;
        // Считаем сколько файлов нужно загрузить
        for (const fileName of projectFiles) {
            const localFilePath = path_1.default.join(project.path, fileName);
            if (fs_1.default.existsSync(localFilePath)) {
                totalFiles++;
            }
        }
        // Проверяем, есть ли папка src
        const srcPath = path_1.default.join(project.path, 'src');
        const hasSrcFolder = fs_1.default.existsSync(srcPath);
        if (hasSrcFolder) {
            totalFiles++; // Добавляем папку src к общему количеству
            console.log(`📁 Найдена папка src для ${project.name}`);
        }
        if (totalFiles === 0) {
            console.log(`⚠️ Не найдено файлов для загрузки в ${project.name}`);
            callback();
            return;
        }
        // Создаем одно SFTP соединение для всех файлов
        conn.sftp((err, sftp) => {
            if (err) {
                console.log(`❌ Ошибка SFTP для ${project.name}: ${err.message}`);
                callback();
                return;
            }
            // Загружаем отдельные файлы
            for (const fileName of projectFiles) {
                const localFilePath = path_1.default.join(project.path, fileName);
                const remoteFilePath = path_1.default.join(remotePath, fileName);
                if (fs_1.default.existsSync(localFilePath)) {
                    console.log(`📄 Загрузка ${fileName}...`);
                    sftp.fastPut(localFilePath, remoteFilePath, (err) => {
                        if (err) {
                            console.log(`❌ Ошибка загрузки ${fileName} для ${project.name}: ${err.message}`);
                            logs.push(`Ошибка загрузки ${fileName}: ${err.message}`);
                        }
                        else {
                            console.log(`✅ ${fileName} загружен`);
                            logs.push(`${fileName} загружен`);
                        }
                        uploadedCount++;
                        if (uploadedCount === totalFiles) {
                            // Загружаем папку src если есть
                            if (hasSrcFolder) {
                                this.uploadDirectory(sftp, srcPath, path_1.default.join(remotePath, 'src'), logs, callback);
                            }
                            else {
                                callback();
                            }
                        }
                    });
                }
            }
            // Если нет файлов для загрузки, но есть папка src
            if (uploadedCount === 0 && hasSrcFolder) {
                this.uploadDirectory(sftp, srcPath, path_1.default.join(remotePath, 'src'), logs, callback);
            }
        });
    }
    uploadDockerComposeProject(sftp, project, remotePath, logs, callback) {
        const buildScriptsPath = path_1.default.join(process.cwd(), 'build-scripts');
        const dockerComposePath = path_1.default.join(buildScriptsPath, 'docker-compose.yml');
        const remoteDockerComposePath = path_1.default.join(remotePath, 'docker-compose.yml');
        // Загружаем docker-compose.yml
        sftp.fastPut(dockerComposePath, remoteDockerComposePath, (err) => {
            if (err) {
                logs.push(`Ошибка загрузки docker-compose.yml: ${err.message}`);
            }
            else {
                logs.push('docker-compose.yml загружен');
                console.log(`✅ docker-compose.yml загружен для ${project.name}`);
            }
            // Загружаем исходники проекта
            this.uploadProjectSource(sftp, project, remotePath, logs, callback);
        });
    }
    uploadDirectory(sftp, localPath, remotePath, logs, callback) {
        const files = fs_1.default.readdirSync(localPath);
        let uploadedCount = 0;
        // Фильтруем файлы и папки, исключая служебные папки
        const filteredFiles = files.filter(file => {
            const excludedFolders = ['.next', 'node_modules', '.git', 'dist', 'build', 'target', '.idea'];
            return !excludedFolders.includes(file);
        });
        if (filteredFiles.length === 0) {
            callback();
            return;
        }
        console.log(`📁 Загрузка ${filteredFiles.length} элементов из ${path_1.default.basename(localPath)} (исключено ${files.length - filteredFiles.length} служебных папок)...`);
        for (const file of filteredFiles) {
            const localFilePath = path_1.default.join(localPath, file);
            const remoteFilePath = path_1.default.join(remotePath, file);
            const stats = fs_1.default.statSync(localFilePath);
            if (stats.isDirectory()) {
                // Создаем папку на сервере и рекурсивно загружаем
                console.log(`📂 Создание папки: ${file}`);
                // Сначала проверяем существование родительской папки
                sftp.stat(remotePath, (parentErr) => {
                    if (parentErr) {
                        // Родительская папка не существует, создаем её
                        sftp.mkdir(remotePath, true, (parentMkdirErr) => {
                            if (!parentMkdirErr || parentMkdirErr.code === 4) {
                                // Теперь создаем дочернюю папку
                                sftp.mkdir(remoteFilePath, (err) => {
                                    if (!err || err.code === 4) { // 4 = уже существует
                                        this.uploadDirectory(sftp, localFilePath, remoteFilePath, logs, () => {
                                            uploadedCount++;
                                            console.log(`✅ Папка ${file} загружена (${uploadedCount}/${filteredFiles.length})`);
                                            if (uploadedCount === filteredFiles.length) {
                                                callback();
                                            }
                                        });
                                    }
                                    else {
                                        logs.push(`Ошибка создания папки ${remoteFilePath}: ${err.message}`);
                                        console.log(`❌ Ошибка создания папки ${file}: ${err.message}`);
                                        uploadedCount++;
                                        if (uploadedCount === filteredFiles.length) {
                                            callback();
                                        }
                                    }
                                });
                            }
                            else {
                                logs.push(`Ошибка создания родительской папки ${remotePath}: ${parentMkdirErr.message}`);
                                console.log(`❌ Ошибка создания родительской папки: ${parentMkdirErr.message}`);
                                uploadedCount++;
                                if (uploadedCount === filteredFiles.length) {
                                    callback();
                                }
                            }
                        });
                    }
                    else {
                        // Родительская папка существует, создаем дочернюю
                        sftp.mkdir(remoteFilePath, (err) => {
                            if (!err || err.code === 4) { // 4 = уже существует
                                this.uploadDirectory(sftp, localFilePath, remoteFilePath, logs, () => {
                                    uploadedCount++;
                                    console.log(`✅ Папка ${file} загружена (${uploadedCount}/${filteredFiles.length})`);
                                    if (uploadedCount === filteredFiles.length) {
                                        callback();
                                    }
                                });
                            }
                            else {
                                logs.push(`Ошибка создания папки ${remoteFilePath}: ${err.message}`);
                                console.log(`❌ Ошибка создания папки ${file}: ${err.message}`);
                                uploadedCount++;
                                if (uploadedCount === filteredFiles.length) {
                                    callback();
                                }
                            }
                        });
                    }
                });
            }
            else {
                // Загружаем файл
                console.log(`📄 Загрузка файла: ${file}`);
                sftp.fastPut(localFilePath, remoteFilePath, (err) => {
                    if (err) {
                        logs.push(`Ошибка загрузки файла ${file}: ${err.message}`);
                        console.log(`❌ Ошибка загрузки ${file}: ${err.message}`);
                    }
                    else {
                        logs.push(`Файл ${file} загружен`);
                        console.log(`✅ ${file} загружен (${uploadedCount + 1}/${filteredFiles.length})`);
                    }
                    uploadedCount++;
                    if (uploadedCount === filteredFiles.length) {
                        callback();
                    }
                });
            }
        }
    }
    uploadProjectSource(sftp, project, remotePath, logs, callback) {
        // Создаем папку для исходников проекта
        const projectSourcePath = path_1.default.join(remotePath, 'src');
        console.log(`📂 Создание папки src для ${project.name}...`);
        console.log(`📂 Путь: ${projectSourcePath}`);
        // Сначала убеждаемся, что родительская папка существует
        sftp.mkdir(remotePath, (err) => {
            if (!err || err.code === 4) { // 4 = уже существует
                console.log(`✅ Родительская папка готова: ${remotePath}`);
                // Для Node.js проектов загружаем прямо в корневую папку
                if (project.type === 'nodejs') {
                    console.log(`📦 Загружаем всю структуру Node.js проекта ${project.name}...`);
                    this.uploadDirectory(sftp, project.path, remotePath, logs, () => {
                        console.log(`✅ Структура проекта загружена для ${project.name}`);
                        callback();
                    });
                }
                else {
                    // Для других типов проектов создаем папку src
                    sftp.mkdir(projectSourcePath, (err) => {
                        if (!err || err.code === 4) { // 4 = уже существует
                            console.log(`✅ Папка src создана для ${project.name}`);
                            // Для других типов проектов загружаем только основные файлы
                            const projectFiles = ['pom.xml', 'package.json', 'requirements.txt', 'go.mod', 'Dockerfile', 'CMakeLists.txt'];
                            let uploadedCount = 0;
                            let totalFiles = 0;
                            // Считаем сколько файлов нужно загрузить
                            for (const fileName of projectFiles) {
                                const localFilePath = path_1.default.join(project.path, fileName);
                                if (fs_1.default.existsSync(localFilePath)) {
                                    totalFiles++;
                                }
                            }
                            if (totalFiles === 0) {
                                console.log(`⚠️ Не найдено файлов для загрузки в ${project.name}`);
                                callback();
                                return;
                            }
                            console.log(`📤 Загрузка ${totalFiles} файлов для ${project.name}...`);
                            for (const fileName of projectFiles) {
                                const localFilePath = path_1.default.join(project.path, fileName);
                                const remoteFilePath = path_1.default.join(projectSourcePath, fileName);
                                if (fs_1.default.existsSync(localFilePath)) {
                                    console.log(`📄 Загрузка ${fileName}...`);
                                    sftp.fastPut(localFilePath, remoteFilePath, (err) => {
                                        if (!err) {
                                            logs.push(`Файл ${fileName} загружен`);
                                            console.log(`✅ ${fileName} загружен`);
                                        }
                                        else {
                                            console.log(`❌ Ошибка загрузки ${fileName}: ${err.message}`);
                                        }
                                        uploadedCount++;
                                        if (uploadedCount === totalFiles) {
                                            console.log(`✅ Все файлы загружены для ${project.name}`);
                                            callback();
                                        }
                                    });
                                }
                            }
                        }
                        else {
                            logs.push(`Ошибка создания папки src: ${err.message}`);
                            console.log(`❌ Ошибка создания папки src для ${project.name}: ${err.message}`);
                            callback();
                        }
                    });
                }
            }
        });
    }
    runDeployment(conn, project, remotePath, logs, resolve) {
        // Проверяем, есть ли docker-compose.yml
        const checkDockerCompose = `cd ${remotePath} && test -f docker-compose.yml && echo "docker-compose found" || echo "no docker-compose"`;
        logs.push(`Проверяем наличие docker-compose.yml...`);
        console.log(`🔍 Проверяем docker-compose.yml для ${project.name}...`);
        // Добавляем таймаут для проверки
        const checkTimeout = setTimeout(() => {
            resolve({
                project: project.name,
                success: false,
                message: 'Таймаут проверки docker-compose.yml (30 секунд)',
                logs
            });
        }, 30 * 1000); // 30 секунд
        conn.exec(checkDockerCompose, (err, stream) => {
            if (err) {
                clearTimeout(checkTimeout);
                resolve({
                    project: project.name,
                    success: false,
                    message: `Ошибка проверки docker-compose: ${err.message}`,
                    logs
                });
                return;
            }
            let hasDockerCompose = false;
            stream.on('data', (data) => {
                const output = data.toString();
                logs.push(output);
                console.log(`📋 Результат проверки docker-compose: ${output.trim()}`);
                if (output.includes('docker-compose found')) {
                    hasDockerCompose = true;
                }
            });
            stream.on('close', () => {
                clearTimeout(checkTimeout);
                if (hasDockerCompose) {
                    console.log(`🐳 Найден docker-compose.yml для ${project.name}, запускаем Docker Compose`);
                    // Просто запускаем docker-compose
                    this.runDockerCompose(conn, project, remotePath, logs, resolve);
                }
                else {
                    console.log(`⚙️ Docker-compose не найден для ${project.name}, используем Makefile`);
                    // Используем старую логику с Makefile
                    this.runMakefileDeployment(conn, project, remotePath, logs, resolve);
                }
            });
        });
    }
    runDockerCompose(conn, project, remotePath, logs, resolve) {
        // Сначала проверяем запущенные контейнеры
        console.log(`🔍 Проверяем запущенные контейнеры на сервере...`);
        conn.exec(`docker ps`, (err, stream) => {
            if (err) {
                console.log(`⚠️ Не удалось проверить контейнеры: ${err.message}`);
            }
            let runningContainers = '';
            stream.on('data', (data) => {
                const output = data.toString();
                runningContainers += output;
                logs.push(output);
            });
            stream.on('close', () => {
                console.log(`📋 Запущенные контейнеры:`);
                console.log(runningContainers);
                // Теперь проверяем содержимое docker-compose.yml
                console.log(`🔍 Проверяем docker-compose.yml для ${project.name}...`);
                conn.exec(`cd ${remotePath} && cat docker-compose.yml`, (err, stream) => {
                    if (err) {
                        resolve({
                            project: project.name,
                            success: false,
                            message: `Ошибка чтения docker-compose.yml: ${err.message}`,
                            logs
                        });
                        return;
                    }
                    let composeContent = '';
                    stream.on('data', (data) => {
                        const output = data.toString();
                        composeContent += output;
                        logs.push(output);
                    });
                    stream.on('close', () => {
                        console.log(`📄 Содержимое docker-compose.yml для ${project.name}:`);
                        console.log(composeContent);
                        // Проверяем Dockerfile
                        console.log(`🔍 Проверяем Dockerfile для ${project.name}...`);
                        conn.exec(`cd ${remotePath} && cat Dockerfile`, (err, stream) => {
                            if (err) {
                                console.log(`⚠️ Dockerfile не найден или ошибка чтения: ${err.message}`);
                                logs.push(`Dockerfile не найден: ${err.message}`);
                            }
                            else {
                                let dockerfileContent = '';
                                stream.on('data', (data) => {
                                    const output = data.toString();
                                    dockerfileContent += output;
                                    logs.push(output);
                                });
                                stream.on('close', () => {
                                    console.log(`📄 Содержимое Dockerfile для ${project.name}:`);
                                    console.log(dockerfileContent);
                                    // Проверяем на типичные ошибки
                                    if (dockerfileContent.includes('apt update') && dockerfileContent.includes('FROM alpine')) {
                                        console.log(`⚠️ ВНИМАНИЕ: Обнаружена ошибка в Dockerfile!`);
                                        console.log(`⚠️ Используется 'apt' в Alpine Linux, должно быть 'apk'`);
                                        console.log(`⚠️ Замените 'apt update && apt install' на 'apk update && apk add'`);
                                    }
                                    // Проверяем на проблемы с JAR файлами
                                    if (dockerfileContent.includes('.jar') && !dockerfileContent.includes('ENTRYPOINT') && !dockerfileContent.includes('CMD')) {
                                        console.log(`⚠️ ВНИМАНИЕ: Обнаружена потенциальная проблема с JAR файлом!`);
                                        console.log(`⚠️ JAR файл указан, но нет ENTRYPOINT или CMD для запуска`);
                                        console.log(`⚠️ Добавьте: ENTRYPOINT ["java", "-jar", "your-app.jar"]`);
                                    }
                                    // Проверяем на проблемы с манифестом JAR
                                    if (dockerfileContent.includes('java -jar') && !dockerfileContent.includes('MANIFEST.MF')) {
                                        console.log(`⚠️ ВНИМАНИЕ: Возможная проблема с манифестом JAR!`);
                                        console.log(`⚠️ Если получаете "no main manifest attribute", проверьте pom.xml:`);
                                        console.log(`⚠️ Добавьте в pom.xml: <mainClass>com.example.MainClass</mainClass>`);
                                    }
                                    // Проверяем pom.xml для Java проектов
                                    if (dockerfileContent.includes('.jar') || project.type === 'java') {
                                        console.log(`🔍 Проверяем pom.xml для ${project.name}...`);
                                        conn.exec(`cd ${remotePath}/src && cat pom.xml`, (err, stream) => {
                                            if (err) {
                                                console.log(`⚠️ pom.xml не найден или ошибка чтения: ${err.message}`);
                                            }
                                            else {
                                                let pomContent = '';
                                                stream.on('data', (data) => {
                                                    const output = data.toString();
                                                    pomContent += output;
                                                    logs.push(output);
                                                });
                                                stream.on('close', () => {
                                                    console.log(`📄 Содержимое pom.xml для ${project.name}:`);
                                                    console.log(pomContent);
                                                    // Проверяем на проблемы с манифестом (только для исполняемых JAR)
                                                    if (pomContent.includes('<packaging>jar</packaging>') &&
                                                        !pomContent.includes('<mainClass>') &&
                                                        !pomContent.includes('<start-class>') &&
                                                        !pomContent.includes('<packaging>pom</packaging>')) {
                                                        console.log(`⚠️ ВНИМАНИЕ: Не найден mainClass в pom.xml!`);
                                                        console.log(`⚠️ Это может привести к ошибке "no main manifest attribute"`);
                                                        console.log(`⚠️ Для микросервиса ${project.name} добавьте в pom.xml:`);
                                                        console.log(`⚠️ <properties>`);
                                                        console.log(`⚠️   <start-class>ru.denis.${project.name}.${this.capitalizeFirst(project.name)}Application</start-class>`);
                                                        console.log(`⚠️ </properties>`);
                                                        console.log(`⚠️ Или в spring-boot-maven-plugin:`);
                                                        console.log(`⚠️ <configuration>`);
                                                        console.log(`⚠️   <mainClass>ru.denis.${project.name}.${this.capitalizeFirst(project.name)}Application</mainClass>`);
                                                        console.log(`⚠️ </configuration>`);
                                                    }
                                                    else if (pomContent.includes('<packaging>pom</packaging>')) {
                                                        console.log(`ℹ️ Проект ${project.name} - это родительский POM, mainClass не нужен`);
                                                    }
                                                    // Продолжаем с проверкой портов
                                                    this.checkPortsAndDeploy(conn, project, remotePath, logs, resolve, composeContent);
                                                });
                                            }
                                        });
                                    }
                                    else {
                                        // Продолжаем с проверкой портов
                                        this.checkPortsAndDeploy(conn, project, remotePath, logs, resolve, composeContent);
                                    }
                                });
                            }
                        });
                    });
                });
            });
        });
    }
    checkPortsAndDeploy(conn, project, remotePath, logs, resolve, composeContent) {
        // Проверяем, какие порты используются в docker-compose.yml
        const portMatches = composeContent.match(/"(\d+):\d+"/g);
        if (portMatches) {
            console.log(`🔍 Найденные порты в docker-compose.yml: ${portMatches.join(', ')}`);
            // Проверяем, заняты ли эти порты
            const ports = portMatches.map(match => { var _a; return (_a = match.match(/"(\d+):/)) === null || _a === void 0 ? void 0 : _a[1]; }).filter(Boolean);
            if (ports.length > 0) {
                console.log(`🔍 Проверяем занятость портов: ${ports.join(', ')}`);
                const portCheckCommand = `netstat -tuln | grep -E ":(${ports.join('|')}) " || echo "Порты свободны"`;
                conn.exec(portCheckCommand, (err, stream) => {
                    if (err) {
                        console.log(`⚠️ Не удалось проверить порты: ${err.message}`);
                    }
                    let portsInUse = [];
                    stream.on('data', (data) => {
                        const output = data.toString();
                        console.log(`🔍 Проверка портов: ${output.trim()}`);
                        logs.push(output);
                        // Парсим занятые порты
                        const portMatches = output.match(/:(\d+)\s/);
                        if (portMatches) {
                            portsInUse.push(portMatches[1]);
                        }
                    });
                    stream.on('close', () => {
                        if (portsInUse.length > 0) {
                            console.log(`⚠️ ВНИМАНИЕ: Обнаружены конфликты портов!`);
                            console.log(`⚠️ Занятые порты: ${portsInUse.join(', ')}`);
                            console.log(`⚠️ Это может привести к ошибке "port is already allocated"`);
                            console.log(`⚠️ Решения:`);
                            console.log(`⚠️ 1) Измените порты в docker-compose.yml`);
                            console.log(`⚠️ 2) Остановите контейнеры, использующие эти порты`);
                            console.log(`⚠️ 3) Используйте docker-compose down перед запуском`);
                        }
                        else {
                            console.log(`✅ Все порты свободны`);
                        }
                        // Сначала собираем проект, затем запускаем docker-compose
                        this.buildProject(conn, project, remotePath, logs, () => {
                            this.executeDockerCompose(conn, project, remotePath, logs, resolve);
                        });
                    });
                });
            }
            else {
                // Сначала собираем проект, затем запускаем docker-compose
                this.buildProject(conn, project, remotePath, logs, () => {
                    this.executeDockerCompose(conn, project, remotePath, logs, resolve);
                });
            }
        }
        else {
            console.log(`ℹ️ Порты не найдены в docker-compose.yml`);
            // Сначала собираем проект, затем запускаем docker-compose
            this.buildProject(conn, project, remotePath, logs, () => {
                this.executeDockerCompose(conn, project, remotePath, logs, resolve);
            });
        }
    }
    uploadGradleProject(conn, project, remotePath, logs, callback) {
        console.log(`📁 Загрузка Gradle проекта ${project.name}...`);
        conn.sftp((err, sftp) => {
            if (err) {
                console.log(`❌ Ошибка SFTP для ${project.name}: ${err.message}`);
                callback();
                return;
            }
            // Загружаем весь проект рекурсивно
            this.uploadDirectory(sftp, project.path, remotePath, logs, () => {
                console.log(`✅ Gradle проект ${project.name} загружен`);
                logs.push(`Gradle проект ${project.name} загружен`);
                callback();
            });
        });
    }
    buildGradleProject(conn, project, remotePath, logs, callback) {
        console.log(`🔨 Собираем Gradle проект ${project.name}...`);
        // Сначала делаем gradlew исполняемым, затем собираем
        const buildCommand = `cd ${remotePath} && chmod +x gradlew && ./gradlew clean build -x test`;
        logs.push(`Сборка Gradle проекта: ${buildCommand}`);
        // Добавляем таймаут для сборки (15 минут для больших проектов)
        const buildTimeout = setTimeout(() => {
            console.log(`⏰ Таймаут сборки Gradle проекта ${project.name} (15 минут)`);
            callback();
        }, 15 * 60 * 1000);
        conn.exec(buildCommand, (err, stream) => {
            if (err) {
                clearTimeout(buildTimeout);
                console.log(`❌ Ошибка сборки Gradle проекта ${project.name}: ${err.message}`);
                logs.push(`Ошибка сборки: ${err.message}`);
                callback();
                return;
            }
            stream.on('data', (data) => {
                const output = data.toString();
                process.stdout.write(output);
                logs.push(output);
            });
            stream.on('close', (code) => {
                clearTimeout(buildTimeout);
                if (code === 0) {
                    console.log(`✅ Сборка Gradle проекта ${project.name} завершена успешно`);
                    logs.push(`Сборка Gradle проекта завершена успешно`);
                }
                else {
                    console.log(`⚠️ Сборка Gradle проекта ${project.name} завершена с кодом ${code}`);
                    logs.push(`Сборка Gradle проекта завершена с кодом ${code}`);
                }
                callback();
            });
        });
    }
    buildProject(conn, project, remotePath, logs, callback) {
        console.log(`🔨 Собираем проект ${project.name}...`);
        // Определяем тип сборки на основе файлов проекта
        const hasPomXml = fs_1.default.existsSync(path_1.default.join(project.path, 'pom.xml'));
        const hasGradleWrapper = fs_1.default.existsSync(path_1.default.join(project.path, 'gradlew'));
        const hasPackageJson = fs_1.default.existsSync(path_1.default.join(project.path, 'package.json'));
        let buildCommand = '';
        let buildType = '';
        if (hasPomXml) {
            buildCommand = 'mvn clean package -DskipTests';
            buildType = 'Maven';
        }
        else if (hasGradleWrapper) {
            buildCommand = './gradlew clean build -x test';
            buildType = 'Gradle';
        }
        else if (hasPackageJson) {
            buildCommand = 'npm install && npm run build';
            buildType = 'Node.js';
        }
        else {
            console.log(`⚠️ Не найден файл сборки для ${project.name}, пропускаем сборку`);
            callback();
            return;
        }
        console.log(`🔨 Используем ${buildType} для сборки ${project.name}`);
        console.log(`📦 Команда сборки: ${buildCommand}`);
        const fullBuildCommand = `cd ${remotePath} && ${buildCommand}`;
        logs.push(`Сборка проекта: ${fullBuildCommand}`);
        // Добавляем таймаут для сборки (10 минут)
        const buildTimeout = setTimeout(() => {
            console.log(`⏰ Таймаут сборки для ${project.name} (10 минут)`);
            callback();
        }, 10 * 60 * 1000);
        conn.exec(fullBuildCommand, (err, stream) => {
            if (err) {
                clearTimeout(buildTimeout);
                console.log(`❌ Ошибка сборки ${project.name}: ${err.message}`);
                logs.push(`Ошибка сборки: ${err.message}`);
                callback();
                return;
            }
            stream.on('data', (data) => {
                const output = data.toString();
                process.stdout.write(output);
                logs.push(output);
            });
            stream.on('close', (code) => {
                clearTimeout(buildTimeout);
                if (code === 0) {
                    console.log(`✅ Сборка ${project.name} завершена успешно`);
                    logs.push(`Сборка завершена успешно`);
                }
                else {
                    console.log(`⚠️ Сборка ${project.name} завершена с кодом ${code}`);
                    logs.push(`Сборка завершена с кодом ${code}`);
                }
                callback();
            });
        });
    }
    executeDockerCompose(conn, project, remotePath, logs, resolve) {
        // Теперь запускаем docker-compose
        const deployCommand = `cd ${remotePath} && docker-compose down && docker-compose up -d --build`;
        logs.push(`Запуск docker-compose: ${deployCommand}`);
        console.log(`🐳 Запуск docker-compose для ${project.name}...`);
        console.log(`⏱️ Это может занять несколько минут...`);
        // Добавляем таймаут для docker-compose
        const dockerTimeout = setTimeout(() => {
            conn.end();
            resolve({
                project: project.name,
                success: false,
                message: 'Таймаут Docker Compose (10 минут)',
                logs
            });
        }, 10 * 60 * 1000); // 10 минут
        conn.exec(deployCommand, (err, stream) => {
            if (err) {
                clearTimeout(dockerTimeout);
                resolve({
                    project: project.name,
                    success: false,
                    message: `Ошибка выполнения docker-compose: ${err.message}`,
                    logs
                });
                return;
            }
            stream.on('close', (code) => {
                clearTimeout(dockerTimeout);
                conn.end();
                if (code === 0) {
                    console.log(`✅ Docker Compose завершен успешно для ${project.name}`);
                    resolve({
                        project: project.name,
                        success: true,
                        message: 'Docker Compose развертывание завершено успешно',
                        logs
                    });
                }
                else {
                    console.log(`❌ Docker Compose завершился с кодом ${code} для ${project.name}`);
                    // Добавляем диагностику для кода 17
                    let errorMessage = `Docker Compose завершился с кодом ${code}`;
                    if (code === 17) {
                        errorMessage += ' (Ошибка: не удалось запустить контейнеры. Возможные причины:';
                        errorMessage += ' 1) Ошибка в Dockerfile (например, apt вместо apk для Alpine)';
                        errorMessage += ' 2) Конфликт портов';
                        errorMessage += ' 3) Недостаточно ресурсов';
                        errorMessage += ' 4) Проблемы с сетью. Проверьте логи выше)';
                    }
                    else if (code === 1) {
                        errorMessage += ' (Общая ошибка Docker Compose)';
                    }
                    else if (code === 2) {
                        errorMessage += ' (Ошибка конфигурации docker-compose.yml)';
                    }
                    else if (code === 127) {
                        errorMessage += ' (Команда не найдена - проверьте Dockerfile)';
                    }
                    resolve({
                        project: project.name,
                        success: false,
                        message: errorMessage,
                        logs
                    });
                }
            });
            stream.on('data', (data) => {
                const output = data.toString();
                logs.push(output);
                // Выводим логи в реальном времени
                process.stdout.write(output);
            });
        });
    }
    runMakefileDeployment(conn, project, remotePath, logs, resolve) {
        // Сначала проверяем, что есть в папке
        console.log(`🔍 Проверяем содержимое папки для ${project.name}...`);
        conn.exec(`cd ${remotePath} && ls -la`, (err, stream) => {
            if (err) {
                console.log(`⚠️ Не удалось проверить содержимое папки: ${err.message}`);
            }
            stream.on('data', (data) => {
                const output = data.toString();
                console.log(`📁 Содержимое папки: ${output.trim()}`);
                logs.push(output);
            });
            stream.on('close', () => {
                // Проверяем наличие Makefile
                console.log(`🔍 Проверяем наличие Makefile для ${project.name}...`);
                conn.exec(`cd ${remotePath} && test -f Makefile && echo "Makefile found" || echo "no Makefile"`, (err, stream) => {
                    if (err) {
                        console.log(`⚠️ Ошибка проверки Makefile: ${err.message}`);
                    }
                    let hasMakefile = false;
                    stream.on('data', (data) => {
                        const output = data.toString();
                        console.log(`📋 Результат проверки Makefile: ${output.trim()}`);
                        logs.push(output);
                        if (output.includes('Makefile found')) {
                            hasMakefile = true;
                        }
                    });
                    stream.on('close', () => {
                        if (hasMakefile) {
                            console.log(`✅ Makefile найден для ${project.name}`);
                            this.executeMakefile(conn, project, remotePath, logs, resolve);
                        }
                        else {
                            console.log(`❌ Makefile не найден для ${project.name}, пробуем стандартные средства`);
                            // Пробуем развернуть проект стандартными средствами
                            this.runStandardDeployment(conn, project, remotePath, logs, resolve);
                        }
                    });
                });
            });
        });
    }
    executeMakefile(conn, project, remotePath, logs, resolve) {
        // Сначала делаем скрипты исполняемыми
        const makeScriptsExecutable = `cd ${remotePath} && chmod +x *.sh && chmod +x build-*.sh`;
        logs.push(`Делаем скрипты исполняемыми...`);
        console.log(`🔧 Настройка скриптов для ${project.name}...`);
        console.log(`🔧 Выполняем: ${makeScriptsExecutable}`);
        conn.exec(makeScriptsExecutable, (err, stream) => {
            if (err) {
                logs.push(`Предупреждение: не удалось сделать скрипты исполняемыми: ${err.message}`);
                console.log(`⚠️ Предупреждение: ${err.message}`);
            }
            stream.on('data', (data) => {
                const output = data.toString();
                logs.push(output);
                if (output.trim()) {
                    console.log(`🔧 Настройка: ${output.trim()}`);
                }
            });
            stream.on('close', () => {
                console.log(`✅ Скрипты настроены для ${project.name}`);
                // Запускаем развертывание через Makefile
                const deployCommand = `cd ${remotePath} && make ${project.name}-deploy`;
                logs.push(`Выполнение команды: ${deployCommand}`);
                console.log(`⚙️ Запуск Makefile для ${project.name}...`);
                console.log(`⚙️ Выполняем: ${deployCommand}`);
                console.log(`⏱️ Это может занять несколько минут...`);
                // Добавляем таймаут для Makefile
                const makeTimeout = setTimeout(() => {
                    conn.end();
                    resolve({
                        project: project.name,
                        success: false,
                        message: 'Таймаут Makefile (10 минут)',
                        logs
                    });
                }, 10 * 60 * 1000); // 10 минут
                conn.exec(deployCommand, (err, stream) => {
                    if (err) {
                        clearTimeout(makeTimeout);
                        resolve({
                            project: project.name,
                            success: false,
                            message: `Ошибка выполнения команды: ${err.message}`,
                            logs
                        });
                        return;
                    }
                    stream.on('close', (code) => {
                        clearTimeout(makeTimeout);
                        conn.end();
                        if (code === 0) {
                            console.log(`✅ Makefile завершен успешно для ${project.name}`);
                            resolve({
                                project: project.name,
                                success: true,
                                message: 'Makefile развертывание завершено успешно',
                                logs
                            });
                        }
                        else {
                            console.log(`❌ Makefile завершился с кодом ${code} для ${project.name}`);
                            resolve({
                                project: project.name,
                                success: false,
                                message: `Makefile завершился с кодом ${code}`,
                                logs
                            });
                        }
                    });
                    stream.on('data', (data) => {
                        const output = data.toString();
                        logs.push(output);
                        // Выводим логи в реальном времени
                        process.stdout.write(output);
                    });
                });
            });
        });
    }
    checkAndInstallDependencies(projects) {
        return __awaiter(this, void 0, void 0, function* () {
            return new Promise((resolve) => {
                const conn = new ssh2_1.Client();
                const logs = [];
                conn.on('ready', () => {
                    logs.push('SSH соединение установлено для проверки зависимостей');
                    // Определяем необходимые программы
                    const requiredPrograms = this.getRequiredPrograms(projects);
                    const installCommands = this.getInstallCommands(requiredPrograms, projects);
                    // Выполняем проверку и установку
                    this.executeSystemSetup(conn, installCommands, logs, resolve);
                });
                conn.on('error', (err) => {
                    resolve({
                        project: 'system',
                        success: false,
                        message: `Ошибка SSH соединения: ${err.message}`,
                        logs
                    });
                });
                const connectOptions = {
                    host: this.config.host,
                    port: this.config.port,
                    username: this.config.username,
                    password: this.config.password
                };
                conn.connect(connectOptions);
            });
        });
    }
    getRequiredPrograms(projects) {
        const programs = new Set();
        for (const project of projects) {
            switch (project.type) {
                case 'docker':
                    programs.add('docker');
                    programs.add('docker-compose');
                    break;
                case 'java':
                    programs.add('java');
                    programs.add('maven');
                    break;
                case 'gradle':
                    programs.add('java');
                    programs.add('gradle');
                    break;
                case 'nodejs':
                    programs.add('nodejs');
                    // Определяем, какие пакетные менеджеры нужны
                    this.addNodejsPackageManagers(programs, project);
                    break;
                case 'python':
                    programs.add('python3');
                    programs.add('pip');
                    break;
                case 'go':
                    programs.add('go');
                    break;
                case 'cpp':
                    programs.add('gcc');
                    programs.add('make');
                    programs.add('cmake');
                    break;
            }
        }
        // Всегда нужен make для выполнения скриптов
        programs.add('make');
        return Array.from(programs);
    }
    detectJavaVersion(projects) {
        console.log(`🔍 Определяем требуемую версию Java...`);
        for (const project of projects) {
            const projectPath = project.path;
            // Проверяем build.gradle в корне проекта
            const buildGradlePath = path_1.default.join(projectPath, 'build.gradle');
            if (fs_1.default.existsSync(buildGradlePath)) {
                const version = this.checkGradleFileForJavaVersion(buildGradlePath, project.name);
                if (version)
                    return version;
            }
            // Проверяем buildSrc/build.gradle (для Gradle проектов)
            const buildSrcGradlePath = path_1.default.join(projectPath, 'buildSrc', 'build.gradle');
            if (fs_1.default.existsSync(buildSrcGradlePath)) {
                const version = this.checkGradleFileForJavaVersion(buildSrcGradlePath, `${project.name}/buildSrc`);
                if (version)
                    return version;
            }
            // Проверяем pom.xml
            const pomPath = path_1.default.join(projectPath, 'pom.xml');
            if (fs_1.default.existsSync(pomPath)) {
                try {
                    const content = fs_1.default.readFileSync(pomPath, 'utf8');
                    // Ищем maven.compiler.source или maven.compiler.target
                    const sourceMatch = content.match(/<maven\.compiler\.source>(\d+)<\/maven\.compiler\.source>/);
                    const targetMatch = content.match(/<maven\.compiler\.target>(\d+)<\/maven\.compiler\.target>/);
                    const javaVersionMatch = content.match(/<java\.version>(\d+)<\/java\.version>/);
                    if (sourceMatch) {
                        const version = sourceMatch[1];
                        console.log(`📋 Найдена maven.compiler.source: Java ${version} в ${project.name}`);
                        return this.mapJavaVersion(version);
                    }
                    if (targetMatch) {
                        const version = targetMatch[1];
                        console.log(`📋 Найдена maven.compiler.target: Java ${version} в ${project.name}`);
                        return this.mapJavaVersion(version);
                    }
                    if (javaVersionMatch) {
                        const version = javaVersionMatch[1];
                        console.log(`📋 Найдена java.version: Java ${version} в ${project.name}`);
                        return this.mapJavaVersion(version);
                    }
                }
                catch (error) {
                    console.log(`⚠️ Ошибка чтения pom.xml для ${project.name}: ${error}`);
                }
            }
            // Проверяем gradle.properties
            const gradlePropsPath = path_1.default.join(projectPath, 'gradle.properties');
            if (fs_1.default.existsSync(gradlePropsPath)) {
                try {
                    const content = fs_1.default.readFileSync(gradlePropsPath, 'utf8');
                    const javaVersionMatch = content.match(/org\.gradle\.java\.home=.*java-(\d+)/);
                    if (javaVersionMatch) {
                        const version = javaVersionMatch[1];
                        console.log(`📋 Найдена org.gradle.java.home: Java ${version} в ${project.name}`);
                        return this.mapJavaVersion(version);
                    }
                }
                catch (error) {
                    console.log(`⚠️ Ошибка чтения gradle.properties для ${project.name}: ${error}`);
                }
            }
        }
        // По умолчанию возвращаем Java 17
        console.log(`📋 Версия Java не определена, используем Java 17 по умолчанию`);
        return '17';
    }
    mapJavaVersion(version) {
        const versionMap = {
            '8': '8',
            '11': '11',
            '17': '17',
            '21': '21',
            '22': '21', // Fallback to 21 if 22 not available
            '23': '21' // Fallback to 21 if 23 not available
        };
        return versionMap[version] || '17';
    }
    checkGradleFileForJavaVersion(filePath, projectName) {
        try {
            const content = fs_1.default.readFileSync(filePath, 'utf8');
            // Ищем sourceCompatibility или targetCompatibility
            const sourceMatch = content.match(/sourceCompatibility\s*=\s*JavaVersion\.VERSION_(\d+)/);
            const targetMatch = content.match(/targetCompatibility\s*=\s*JavaVersion\.VERSION_(\d+)/);
            const versionMatch = content.match(/java\s*{\s*sourceCompatibility\s*=\s*JavaVersion\.VERSION_(\d+)/);
            if (sourceMatch) {
                const version = sourceMatch[1];
                console.log(`📋 Найдена sourceCompatibility: Java ${version} в ${projectName}`);
                return this.mapJavaVersion(version);
            }
            if (targetMatch) {
                const version = targetMatch[1];
                console.log(`📋 Найдена targetCompatibility: Java ${version} в ${projectName}`);
                return this.mapJavaVersion(version);
            }
            if (versionMatch) {
                const version = versionMatch[1];
                console.log(`📋 Найдена java.sourceCompatibility: Java ${version} в ${projectName}`);
                return this.mapJavaVersion(version);
            }
            // Проверяем на наличие Java 21 требований (например, в OpenSearch)
            if (content.includes('Java 21') || content.includes('javaVersion=21') || content.includes('VERSION_21')) {
                console.log(`📋 Обнаружены требования Java 21 в ${projectName}`);
                return '21';
            }
        }
        catch (error) {
            console.log(`⚠️ Ошибка чтения ${filePath} для ${projectName}: ${error}`);
        }
        return null;
    }
    getInstallCommands(programs, projects) {
        const commands = [];
        // Определяем требуемую версию Java
        const requiredJavaVersion = this.detectJavaVersion(projects);
        console.log(`☕ Требуемая версия Java: ${requiredJavaVersion}`);
        // Сначала проверяем, что уже установлено
        const checkCommands = this.getCheckCommands(programs);
        commands.push(...checkCommands);
        // Обновляем пакетный менеджер
        commands.push('apt-get update');
        for (const program of programs) {
            switch (program) {
                case 'docker':
                    commands.push('which docker || (apt-get install -y docker.io && systemctl start docker && systemctl enable docker)');
                    break;
                case 'docker-compose':
                    commands.push('which docker-compose || (curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose && chmod +x /usr/local/bin/docker-compose)');
                    break;
                case 'java':
                    const javaInstallCommand = this.getJavaInstallCommand(requiredJavaVersion);
                    commands.push(javaInstallCommand);
                    break;
                case 'maven':
                    commands.push('mvn -version || apt-get install -y maven');
                    break;
                case 'nodejs':
                    commands.push('node --version || (curl -fsSL https://deb.nodesource.com/setup_18.x | bash - && apt-get install -y nodejs)');
                    break;
                case 'npm':
                    // npm устанавливается вместе с nodejs
                    break;
                case 'python3':
                    commands.push('python3 --version || apt-get install -y python3 python3-pip');
                    break;
                case 'pip':
                    // pip устанавливается вместе с python3
                    break;
                case 'go':
                    commands.push('go version || (wget https://go.dev/dl/go1.21.0.linux-amd64.tar.gz && tar -C /usr/local -xzf go1.21.0.linux-amd64.tar.gz && echo "export PATH=$PATH:/usr/local/go/bin" >> /etc/profile)');
                    break;
                case 'gcc':
                    commands.push('gcc --version || apt-get install -y build-essential');
                    break;
                case 'make':
                    commands.push('make --version || apt-get install -y make');
                    break;
                case 'cmake':
                    commands.push('cmake --version || apt-get install -y cmake');
                    break;
            }
        }
        return commands;
    }
    getJavaInstallCommand(version) {
        const javaVersionMap = {
            '8': 'openjdk-8-jdk',
            '11': 'openjdk-11-jdk',
            '17': 'openjdk-17-jdk',
            '21': 'openjdk-21-jdk'
        };
        const packageName = javaVersionMap[version] || 'openjdk-17-jdk';
        const actualVersion = version || '17';
        return `java -version 2>&1 | grep -q "version \"${actualVersion}" || apt-get install -y ${packageName}`;
    }
    getCheckCommands(programs) {
        const commands = [];
        commands.push('echo "=== Проверка установленных программ ==="');
        for (const program of programs) {
            switch (program) {
                case 'docker':
                    commands.push('echo "Docker:" && (docker --version || echo "Docker не установлен")');
                    break;
                case 'docker-compose':
                    commands.push('echo "Docker Compose:" && (docker-compose --version || echo "Docker Compose не установлен")');
                    break;
                case 'java':
                    commands.push('echo "Java:" && (java -version || echo "Java не установлена")');
                    break;
                case 'maven':
                    commands.push('echo "Maven:" && (mvn -version || echo "Maven не установлен")');
                    break;
                case 'nodejs':
                    commands.push('echo "Node.js:" && (node --version || echo "Node.js не установлен")');
                    break;
                case 'npm':
                    commands.push('echo "NPM:" && (npm --version || echo "NPM не установлен")');
                    break;
                case 'python3':
                    commands.push('echo "Python3:" && (python3 --version || echo "Python3 не установлен")');
                    break;
                case 'pip':
                    commands.push('echo "Pip:" && (pip3 --version || echo "Pip не установлен")');
                    break;
                case 'go':
                    commands.push('echo "Go:" && (go version || echo "Go не установлен")');
                    break;
                case 'gcc':
                    commands.push('echo "GCC:" && (gcc --version || echo "GCC не установлен")');
                    break;
                case 'make':
                    commands.push('echo "Make:" && (make --version || echo "Make не установлен")');
                    break;
                case 'cmake':
                    commands.push('echo "CMake:" && (cmake --version || echo "CMake не установлен")');
                    break;
            }
        }
        commands.push('echo "=== Конец проверки ==="');
        return commands;
    }
    executeSystemSetupKeepAlive(conn, commands, logs, callback) {
        if (commands.length === 0) {
            callback();
            return;
        }
        const command = commands.shift();
        logs.push(`Выполнение: ${command}`);
        console.log(`📦 ${command}`);
        conn.exec(command, (err, stream) => {
            if (err) {
                logs.push(`Ошибка выполнения команды: ${err.message}`);
                console.log(`❌ Ошибка: ${err.message}`);
                callback();
                return;
            }
            stream.on('close', (code) => {
                if (code === 0) {
                    logs.push(`Команда выполнена успешно`);
                    console.log(`✅ Команда выполнена успешно`);
                }
                else {
                    logs.push(`Команда завершилась с кодом ${code}`);
                    console.log(`⚠️ Команда завершилась с кодом ${code}`);
                }
                // Выполняем следующую команду
                this.executeSystemSetupKeepAlive(conn, commands, logs, callback);
            });
            stream.on('data', (data) => {
                const output = data.toString();
                logs.push(output);
                process.stdout.write(output);
            });
        });
    }
    executeSystemSetup(conn, commands, logs, resolve) {
        if (commands.length === 0) {
            conn.end();
            resolve({
                project: 'system',
                success: true,
                message: 'Все необходимые программы уже установлены',
                logs
            });
            return;
        }
        const command = commands.shift();
        logs.push(`Выполнение: ${command}`);
        console.log(`📦 ${command}`);
        conn.exec(command, (err, stream) => {
            if (err) {
                logs.push(`Ошибка выполнения команды: ${err.message}`);
                console.log(`❌ Ошибка: ${err.message}`);
                conn.end();
                resolve({
                    project: 'system',
                    success: false,
                    message: `Ошибка выполнения команды: ${err.message}`,
                    logs
                });
                return;
            }
            stream.on('close', (code) => {
                if (code === 0) {
                    logs.push(`Команда выполнена успешно`);
                    console.log(`✅ Команда выполнена успешно`);
                    // Выполняем следующую команду
                    this.executeSystemSetup(conn, commands, logs, resolve);
                }
                else {
                    logs.push(`Команда завершилась с кодом ${code}`);
                    console.log(`⚠️ Команда завершилась с кодом ${code}`);
                    // Продолжаем выполнение (некоторые команды могут завершаться с кодом != 0, но это нормально)
                    this.executeSystemSetup(conn, commands, logs, resolve);
                }
            });
            stream.on('data', (data) => {
                const output = data.toString();
                logs.push(output);
                // Выводим логи в реальном времени
                process.stdout.write(output);
            });
        });
    }
    createBackup(projectName) {
        return __awaiter(this, void 0, void 0, function* () {
            return new Promise((resolve) => {
                const conn = new ssh2_1.Client();
                conn.on('ready', () => {
                    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
                    const backupName = `${projectName}-backup-${timestamp}.tar.gz`;
                    const backupCommand = `tar -czf ${this.config.backupPath}/${backupName} ${this.config.deployPath}/${projectName}`;
                    conn.exec(backupCommand, (err, stream) => {
                        if (err) {
                            resolve(false);
                            return;
                        }
                        stream.on('close', (code) => {
                            conn.end();
                            resolve(code === 0);
                        });
                    });
                });
                conn.on('error', () => {
                    resolve(false);
                });
                const connectOptions = {
                    host: this.config.host,
                    port: this.config.port,
                    username: this.config.username,
                    password: this.config.password
                };
                conn.connect(connectOptions);
            });
        });
    }
    createDockerComposeForProject(sftp, project, remotePath, logs, callback) {
        console.log(`🔧 Создаем docker-compose.yml для ${project.name}...`);
        // Проверяем, есть ли существующий docker-compose.yml
        const existingComposePath = path_1.default.join(project.path, 'docker-compose.yml');
        const buildScriptsPath = path_1.default.join(process.cwd(), 'build-scripts');
        const generatedComposePath = path_1.default.join(buildScriptsPath, 'docker-compose.yml');
        let dockerComposeContent;
        if (fs_1.default.existsSync(existingComposePath)) {
            console.log(`📄 Найден существующий docker-compose.yml для ${project.name}`);
            dockerComposeContent = fs_1.default.readFileSync(existingComposePath, 'utf8');
            // Проверяем, есть ли относительные пути (build: . или build: ./app)
            const hasRelativeBuild = dockerComposeContent.includes('build: .') ||
                dockerComposeContent.includes('build: ./') ||
                dockerComposeContent.includes('context: .') ||
                dockerComposeContent.includes('context: ./');
            if (!hasRelativeBuild) {
                console.log(`🐳 Docker-compose содержит только удаленные образы, создаем Dockerfile и обновляем compose`);
                // Создаем Dockerfile локально
                const dockerfilePath = this.createDockerfileForProject(project);
                if (dockerfilePath) {
                    // Загружаем Dockerfile на сервер
                    this.uploadDockerfileToServer(sftp, dockerfilePath, remotePath, logs);
                }
                dockerComposeContent = this.updateDockerComposeWithLocalBuild(dockerComposeContent, project);
            }
        }
        else if (fs_1.default.existsSync(generatedComposePath)) {
            console.log(`📄 Используем сгенерированный docker-compose.yml для ${project.name}`);
            dockerComposeContent = fs_1.default.readFileSync(generatedComposePath, 'utf8');
        }
        else {
            // Создаем новый docker-compose.yml
            const port = this.getPortForProject(project.name);
            dockerComposeContent = `version: '3.8'

services:
  ${project.name}:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "${port}:${port}"
    environment:
      - NODE_ENV=production
    networks:
      - app-network

networks:
  app-network:
    driver: bridge
`;
        }
        // Создаем временный файл
        const tempFilePath = path_1.default.join(process.cwd(), 'temp-docker-compose.yml');
        fs_1.default.writeFileSync(tempFilePath, dockerComposeContent);
        // Загружаем файл на сервер
        const remoteDockerComposePath = path_1.default.join(remotePath, 'docker-compose.yml');
        sftp.fastPut(tempFilePath, remoteDockerComposePath, (err) => {
            // Удаляем временный файл
            fs_1.default.unlinkSync(tempFilePath);
            if (err) {
                console.log(`❌ Ошибка загрузки docker-compose.yml для ${project.name}: ${err.message}`);
                logs.push(`Ошибка загрузки docker-compose.yml: ${err.message}`);
            }
            else {
                console.log(`✅ docker-compose.yml создан и загружен для ${project.name}`);
                logs.push(`docker-compose.yml создан для ${project.name}`);
            }
            callback();
        });
    }
    createDockerfileForProject(project) {
        console.log(`🐳 Создаем Dockerfile для ${project.name}...`);
        let dockerfileContent;
        switch (project.type) {
            case 'nodejs':
                dockerfileContent = `FROM node:18-alpine

WORKDIR /app

# Копируем package.json и package-lock.json
COPY package*.json ./

# Устанавливаем зависимости
RUN npm ci --only=production

# Копируем исходный код
COPY . .

# Собираем приложение
RUN npm run build

# Открываем порт
EXPOSE 3000

# Запускаем приложение
CMD ["npm", "start"]
`;
                break;
            case 'java':
                dockerfileContent = `FROM openjdk:17-jdk-alpine

WORKDIR /app

# Копируем pom.xml
COPY pom.xml .

# Скачиваем зависимости
RUN mvn dependency:go-offline -B

# Копируем исходный код
COPY src ./src

# Собираем приложение
RUN mvn clean package -DskipTests

# Запускаем приложение
CMD ["java", "-jar", "target/*.jar"]
`;
                break;
            case 'python':
                dockerfileContent = `FROM python:3.9-alpine

WORKDIR /app

# Копируем requirements.txt
COPY requirements.txt .

# Устанавливаем зависимости
RUN pip install --no-cache-dir -r requirements.txt

# Копируем исходный код
COPY . .

# Запускаем приложение
CMD ["python", "app.py"]
`;
                break;
            default:
                dockerfileContent = `FROM alpine:latest

WORKDIR /app

# Копируем все файлы
COPY . .

# Устанавливаем зависимости и запускаем
CMD ["sh", "-c", "echo 'Application started' && sleep infinity"]
`;
        }
        // Создаем временный файл
        const tempFilePath = path_1.default.join(process.cwd(), `temp-Dockerfile-${project.name}`);
        fs_1.default.writeFileSync(tempFilePath, dockerfileContent);
        console.log(`✅ Dockerfile создан для ${project.name} (${project.type})`);
        return tempFilePath;
    }
    uploadDockerfileToServer(sftp, localDockerfilePath, remotePath, logs) {
        const remoteDockerfilePath = path_1.default.join(remotePath, 'Dockerfile');
        sftp.fastPut(localDockerfilePath, remoteDockerfilePath, (err) => {
            // Удаляем временный файл
            fs_1.default.unlinkSync(localDockerfilePath);
            if (err) {
                console.log(`❌ Ошибка загрузки Dockerfile: ${err.message}`);
                logs.push(`Ошибка загрузки Dockerfile: ${err.message}`);
            }
            else {
                console.log(`✅ Dockerfile загружен на сервер`);
                logs.push(`Dockerfile загружен на сервер`);
            }
        });
    }
    updateDockerComposeWithLocalBuild(composeContent, project) {
        console.log(`🔧 Обновляем docker-compose.yml для локальной сборки ${project.name}...`);
        // Определяем порт для проекта
        const port = this.getPortForProject(project.name);
        // Добавляем сервис для локальной сборки
        const localService = `
  ${project.name}-local:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "${port}:${port}"
    environment:
      - NODE_ENV=production
    networks:
      - app-network
`;
        // Добавляем сервис в конец файла перед networks
        const networksIndex = composeContent.lastIndexOf('networks:');
        if (networksIndex !== -1) {
            return composeContent.slice(0, networksIndex) + localService + '\n' + composeContent.slice(networksIndex);
        }
        else {
            // Если нет секции networks, добавляем в конец
            return composeContent + localService + `
networks:
  app-network:
    driver: bridge
`;
        }
    }
    getPortForProject(projectName) {
        // Простое хеширование имени проекта для получения порта
        let hash = 0;
        for (let i = 0; i < projectName.length; i++) {
            const char = projectName.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        // Возвращаем порт в диапазоне 8080-8099
        return 8080 + (Math.abs(hash) % 20);
    }
    runStandardDeployment(conn, project, remotePath, logs, resolve) {
        console.log(`🔧 Развертываем ${project.name} стандартными средствами...`);
        // Определяем тип проекта и команды для развертывания
        let deployCommands = [];
        switch (project.type) {
            case 'nodejs':
                deployCommands = this.getNodejsDeployCommands(project);
                break;
            case 'python':
                deployCommands = [
                    'pip install -r requirements.txt',
                    'python app.py'
                ];
                break;
            case 'java':
                deployCommands = [
                    'mvn clean package -DskipTests',
                    'java -jar target/*.jar'
                ];
                break;
            case 'go':
                deployCommands = [
                    'go mod tidy',
                    'go build -o app',
                    './app'
                ];
                break;
            case 'cpp':
                deployCommands = [
                    'make',
                    './app'
                ];
                break;
            case 'docker':
                deployCommands = [
                    'docker build -t ' + project.name + ' .',
                    'docker run -d -p 8080:8080 ' + project.name
                ];
                break;
            default:
                resolve({
                    project: project.name,
                    success: false,
                    message: `Неизвестный тип проекта: ${project.type}`,
                    logs
                });
                return;
        }
        // Выполняем команды развертывания
        this.executeDeployCommands(conn, project, remotePath, deployCommands, logs, resolve);
    }
    executeDeployCommands(conn, project, remotePath, commands, logs, resolve) {
        if (commands.length === 0) {
            resolve({
                project: project.name,
                success: true,
                message: 'Развертывание завершено',
                logs
            });
            return;
        }
        const command = commands[0];
        const remainingCommands = commands.slice(1);
        // Вывод процесса для всех команд
        console.log(`⏳ [${project.name}] Выполнение команды: ${command}`);
        logs.push(`Выполнение команды: ${command}`);
        if (command.includes('npm install')) {
            console.log(`📦 [${project.name}] Устанавливаем зависимости...`);
            logs.push(`Устанавливаем зависимости: ${command}`);
        }
        else if (command.includes('prisma migrate')) {
            console.log(`🗄️ [${project.name}] Выполняем миграции базы данных...`);
            logs.push(`Выполняем миграции базы данных: ${command}`);
        }
        else if (command.includes('npm run build')) {
            console.log(`🔨 [${project.name}] Собираем проект...`);
            logs.push(`Собираем проект: ${command}`);
        }
        else if (command.includes('npm start')) {
            console.log(`🚀 [${project.name}] Запускаем приложение...`);
            logs.push(`Запускаем приложение: ${command}`);
        }
        else {
            console.log(`🔨 [${project.name}] Выполняем: ${command}`);
            logs.push(`Выполняем: ${command}`);
        }
        const commandTimeout = setTimeout(() => {
            // Потоковый вывод логов при таймауте
            if (logs.length > 0) {
                console.log(`⏳ [${project.name}] Последние логи перед таймаутом:`);
                for (const log of logs) {
                    process.stdout.write(log);
                }
            }
            resolve({
                project: project.name,
                success: false,
                message: `Таймаут выполнения команды: ${command}`,
                logs
            });
        }, 15 * 60 * 1000);
        // Для Node.js проектов выполняем команды в корневой папке проекта
        const executionPath = this.getExecutionPath(project, remotePath);
        conn.exec(`cd ${executionPath} && ${command}`, (err, stream) => {
            if (err) {
                clearTimeout(commandTimeout);
                console.log(`❌ Ошибка выполнения команды: ${err.message}`);
                resolve({
                    project: project.name,
                    success: false,
                    message: `Ошибка выполнения команды: ${err.message}`,
                    logs
                });
                return;
            }
            stream.on('data', (data) => {
                const output = data.toString();
                // Специальная обработка для npm команд
                if (command.includes('npm')) {
                    console.log(`📦 [${project.name}] ${output.trim()}`);
                }
                else {
                    console.log(`🔧 [${project.name}] ${output.trim()}`);
                }
                process.stdout.write(output);
                logs.push(output);
            });
            stream.on('close', (code) => {
                clearTimeout(commandTimeout);
                if (code === 0) {
                    // Специальные сообщения об успешном завершении команд
                    if (command.includes('npm install')) {
                        console.log(`✅ [${project.name}] Зависимости установлены успешно`);
                    }
                    else if (command.includes('prisma migrate')) {
                        console.log(`✅ [${project.name}] Миграции базы данных выполнены успешно`);
                    }
                    else if (command.includes('npm run build')) {
                        console.log(`✅ [${project.name}] Проект собран успешно`);
                    }
                    else if (command.includes('npm start')) {
                        console.log(`✅ [${project.name}] Приложение запущено успешно`);
                    }
                    else {
                        console.log(`✅ [${project.name}] Команда выполнена успешно: ${command}`);
                    }
                    // Выполняем следующую команду
                    this.executeDeployCommands(conn, project, remotePath, remainingCommands, logs, resolve);
                }
                else {
                    console.log(`❌ [${project.name}] Команда завершена с ошибкой (код ${code}): ${command}`);
                    // Если команда завершилась с ошибкой, прекращаем выполнение
                    resolve({
                        project: project.name,
                        success: false,
                        message: `Команда завершена с ошибкой (код ${code}): ${command}`,
                        logs
                    });
                }
            });
        });
    }
    getNodejsDeployCommands(project) {
        var _a, _b;
        console.log(`📦 Используем npm для ${project.name}`);
        const commands = ['npm install'];
        // Проверяем наличие Prisma
        const fs = require('fs');
        const packageJsonPath = path_1.default.join(project.path, 'package.json');
        const prismaSchemaPath = path_1.default.join(project.path, 'prisma', 'schema.prisma');
        if (fs.existsSync(packageJsonPath)) {
            try {
                const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
                const hasPrisma = ((_a = packageJson.dependencies) === null || _a === void 0 ? void 0 : _a.prisma) ||
                    ((_b = packageJson.devDependencies) === null || _b === void 0 ? void 0 : _b.prisma) ||
                    fs.existsSync(prismaSchemaPath);
                if (hasPrisma) {
                    console.log(`🗄️ [${project.name}] Обнаружен Prisma, добавляем migrate`);
                    commands.push('npx prisma migrate deploy');
                }
            }
            catch (error) {
                console.warn(`⚠️ [${project.name}] Ошибка чтения package.json: ${error}`);
            }
        }
        commands.push('npm run build', 'npm start');
        return commands;
    }
    addNodejsPackageManagers(programs, project) {
        // Всегда используем npm для Node.js проектов
        programs.add('npm');
    }
    getExecutionPath(project, remotePath) {
        // Для служебных папок (например, .next, node_modules, src) 
        // выполняем команды в родительской папке, где находится package.json
        const excludedFolders = ['.next', 'node_modules', 'src', 'dist', 'build', 'public', 'components'];
        if (excludedFolders.includes(project.name)) {
            // Возвращаем родительскую папку
            return path_1.default.dirname(remotePath);
        }
        // Для обычных проектов используем текущий путь
        return remotePath;
    }
}
exports.SSHDeployer = SSHDeployer;
