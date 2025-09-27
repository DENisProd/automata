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
Object.defineProperty(exports, "__esModule", { value: true });
exports.DockerManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class DockerManager {
    /**
     * Выполняет Docker Compose команды
     */
    executeDockerCompose(conn, project, remotePath, logs, resolve) {
        console.log(`🐳 Запускаем Docker Compose для ${project.name}...`);
        logs.push(`Запускаем Docker Compose для ${project.name}`);
        const commandTimeout = setTimeout(() => {
            resolve({
                project: project.name,
                success: false,
                message: 'Таймаут выполнения Docker Compose (10 минут)',
                logs
            });
        }, 10 * 60 * 1000); // 10 минут
        conn.exec(`cd ${remotePath} && docker-compose up -d --build`, (err, stream) => {
            if (err) {
                clearTimeout(commandTimeout);
                console.log(`❌ Ошибка выполнения Docker Compose: ${err.message}`);
                resolve({
                    project: project.name,
                    success: false,
                    message: `Ошибка выполнения Docker Compose: ${err.message}`,
                    logs
                });
                return;
            }
            stream.on('data', (data) => {
                const output = data.toString();
                console.log(`🐳 ${output.trim()}`);
                logs.push(output);
            });
            stream.on('close', (code) => {
                clearTimeout(commandTimeout);
                if (code === 0) {
                    console.log(`✅ Docker Compose выполнен успешно для ${project.name}`);
                    resolve({
                        project: project.name,
                        success: true,
                        message: 'Docker Compose выполнен успешно',
                        logs
                    });
                }
                else {
                    console.log(`❌ Docker Compose завершен с ошибкой (код ${code}) для ${project.name}`);
                    resolve({
                        project: project.name,
                        success: false,
                        message: `Docker Compose завершен с ошибкой (код ${code})`,
                        logs
                    });
                }
            });
        });
    }
    /**
     * Выполняет Makefile команды
     */
    executeMakefile(conn, project, remotePath, logs, resolve) {
        console.log(`🔨 Запускаем Makefile для ${project.name}...`);
        logs.push(`Запускаем Makefile для ${project.name}`);
        const commandTimeout = setTimeout(() => {
            resolve({
                project: project.name,
                success: false,
                message: 'Таймаут выполнения Makefile (10 минут)',
                logs
            });
        }, 10 * 60 * 1000); // 10 минут
        conn.exec(`cd ${remotePath} && make`, (err, stream) => {
            if (err) {
                clearTimeout(commandTimeout);
                console.log(`❌ Ошибка выполнения Makefile: ${err.message}`);
                resolve({
                    project: project.name,
                    success: false,
                    message: `Ошибка выполнения Makefile: ${err.message}`,
                    logs
                });
                return;
            }
            stream.on('data', (data) => {
                const output = data.toString();
                console.log(`🔨 ${output.trim()}`);
                logs.push(output);
            });
            stream.on('close', (code) => {
                clearTimeout(commandTimeout);
                if (code === 0) {
                    console.log(`✅ Makefile выполнен успешно для ${project.name}`);
                    resolve({
                        project: project.name,
                        success: true,
                        message: 'Makefile выполнен успешно',
                        logs
                    });
                }
                else {
                    console.log(`❌ Makefile завершен с ошибкой (код ${code}) для ${project.name}`);
                    resolve({
                        project: project.name,
                        success: false,
                        message: `Makefile завершен с ошибкой (код ${code})`,
                        logs
                    });
                }
            });
        });
    }
    /**
     * Создает Dockerfile для проекта
     */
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
        const tempFilePath = path.join(process.cwd(), `temp-Dockerfile-${project.name}`);
        fs.writeFileSync(tempFilePath, dockerfileContent);
        console.log(`✅ Dockerfile создан для ${project.name} (${project.type})`);
        return tempFilePath;
    }
    /**
     * Обновляет docker-compose.yml для локальной сборки
     */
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
    /**
     * Создает docker-compose.yml для проекта
     */
    createDockerComposeForProject(sftp, project, remotePath, logs, callback) {
        console.log(`🔧 Создаем docker-compose.yml для ${project.name}...`);
        // Проверяем, есть ли существующий docker-compose.yml
        const existingComposePath = path.join(project.path, 'docker-compose.yml');
        const buildScriptsPath = path.join(process.cwd(), 'build-scripts');
        const generatedComposePath = path.join(buildScriptsPath, 'docker-compose.yml');
        let dockerComposeContent;
        if (fs.existsSync(existingComposePath)) {
            console.log(`📄 Найден существующий docker-compose.yml для ${project.name}`);
            dockerComposeContent = fs.readFileSync(existingComposePath, 'utf8');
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
        else if (fs.existsSync(generatedComposePath)) {
            console.log(`📄 Используем сгенерированный docker-compose.yml для ${project.name}`);
            dockerComposeContent = fs.readFileSync(generatedComposePath, 'utf8');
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
        const tempFilePath = path.join(process.cwd(), 'temp-docker-compose.yml');
        fs.writeFileSync(tempFilePath, dockerComposeContent);
        // Загружаем файл на сервер
        const remoteDockerComposePath = path.join(remotePath, 'docker-compose.yml');
        sftp.fastPut(tempFilePath, remoteDockerComposePath, (err) => {
            // Удаляем временный файл
            fs.unlinkSync(tempFilePath);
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
    /**
     * Загружает Dockerfile на сервер
     */
    uploadDockerfileToServer(sftp, localDockerfilePath, remotePath, logs) {
        const remoteDockerfilePath = path.join(remotePath, 'Dockerfile');
        sftp.fastPut(localDockerfilePath, remoteDockerfilePath, (err) => {
            // Удаляем временный файл
            fs.unlinkSync(localDockerfilePath);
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
    /**
     * Определяет порт для проекта
     */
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
}
exports.DockerManager = DockerManager;
