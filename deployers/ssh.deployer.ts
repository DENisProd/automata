import { Client } from 'ssh2';
import * as fs from 'fs';
import * as path from 'path';
import { ProjectInfo, DeploymentResult } from '../types';
import { SSHConnectionManager, SSHConnectionConfig } from './modules/ssh-connection';
import { FileUploader } from './modules/file-uploader';
import { CommandExecutor } from './modules/command-executor';
import { DockerManager } from './modules/docker-manager';
import { DependencyManager } from './modules/dependency-manager';

export class SSHDeployer {
  private sshManager: SSHConnectionManager;
  private fileUploader: FileUploader;
  private commandExecutor: CommandExecutor;
  private dockerManager: DockerManager;
  private dependencyManager: DependencyManager;

  constructor(private config: SSHConnectionConfig) {
    this.sshManager = new SSHConnectionManager(config);
    this.fileUploader = new FileUploader();
    this.commandExecutor = new CommandExecutor();
    this.dockerManager = new DockerManager();
    this.dependencyManager = new DependencyManager();
  }

  /**
   * Основной метод развертывания
   */
  async deploy(projects: ProjectInfo[]): Promise<DeploymentResult[]> {
    console.log(`🚀 Начинаем развертывание ${projects?.length || 0} проектов...`);
    
    const results: DeploymentResult[] = [];
    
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
        const microservicesResult = await this.deployMicroservices(strategy.projects);
        results.push(microservicesResult);
        break;
        
      case 'gradle-monolith':
        const gradleResult = await this.deployGradleMonolith(strategy.projects[0]);
        results.push(gradleResult);
        break;
        
      default:
        // Развертываем каждый проект отдельно
        for (const project of projects) {
          const result = await this.deployProject(project);
          results.push(result);
        }
        break;
    }
    
    return results;
  }

  /**
   * Определяет стратегию развертывания
   */
  private determineDeploymentStrategy(projects: ProjectInfo[]): { type: string, projects: ProjectInfo[] } {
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
      } catch (error) {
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
  private async deployMicroservices(projects: ProjectInfo[]): Promise<DeploymentResult> {
    console.log(`🐳 Развертываем микросервисы (${projects.length} проектов)...`);
    
    const logs: string[] = [];
    const mainProject = projects[0];
    const remotePath = `/opt/microservices`;
    
    try {
      // Создаем SSH соединение
      const conn = await this.sshManager.createConnection();
      logs.push('SSH соединение установлено для микросервисов');
      console.log(`🔗 SSH подключение установлено для микросервисов`);
      
      // Проверяем и устанавливаем зависимости
      console.log("🔍 Проверка и установка необходимых программ...");
      const requiredPrograms = this.dependencyManager.getRequiredPrograms(projects);
      const installCommands = this.dependencyManager.getInstallCommands(requiredPrograms, projects);
      
      await new Promise<void>((resolve, reject) => {
        this.commandExecutor.executeSystemSetupKeepAlive(conn, installCommands, logs, () => {
          console.log("✅ Система готова к развертыванию");
          resolve();
        });
      });
      
      // Создаем папку для микросервисов
      await this.sshManager.executeCommand(conn, `mkdir -p ${remotePath}`);
      console.log(`✅ Папка создана для микросервисов`);
      
      // Загружаем исходники всех проектов
      const sftp = await this.sshManager.createSFTPConnection(conn);
      await this.fileUploader.uploadAllProjectSources(sftp, projects, remotePath, logs, () => {});
      
      // Запускаем docker-compose
      await this.dockerManager.executeDockerCompose(conn, mainProject, remotePath, logs, () => {});
      
      // Закрываем соединения
      this.sshManager.closeConnection(conn);
      
      return {
        project: 'microservices',
        success: true,
        message: 'Микросервисы развернуты успешно',
        logs
      };
      
    } catch (error) {
      console.error(`❌ Ошибка развертывания микросервисов: ${error}`);
      return {
        project: 'microservices',
        success: false,
        message: `Ошибка развертывания микросервисов: ${error}`,
        logs
      };
    }
  }

  /**
   * Развертывает Gradle монолит
   */
  private async deployGradleMonolith(project: ProjectInfo): Promise<DeploymentResult> {
    console.log(`🔨 Развертываем Gradle монолит: ${project.name}`);
    
    const logs: string[] = [];
    const remotePath = `/opt/${project.name}`;
    
    try {
      // Создаем SSH соединение
      const conn = await this.sshManager.createConnection();
      logs.push('SSH соединение установлено для Gradle монолита');
      console.log(`🔗 SSH подключение установлено для ${project.name}`);
      
      // Проверяем и устанавливаем зависимости
      console.log("🔍 Проверка и установка необходимых программ...");
      const requiredPrograms = this.dependencyManager.getRequiredPrograms([project]);
      const installCommands = this.dependencyManager.getInstallCommands(requiredPrograms, [project]);
      
      await new Promise<void>((resolve, reject) => {
        this.commandExecutor.executeSystemSetupKeepAlive(conn, installCommands, logs, () => {
          console.log("✅ Система готова к развертыванию");
          resolve();
        });
      });
      
      // Создаем папку для проекта
      await this.sshManager.executeCommand(conn, `mkdir -p ${remotePath}`);
      console.log(`✅ Папка создана для ${project.name}`);
      
      // Загружаем исходники проекта
      const sftp = await this.sshManager.createSFTPConnection(conn);
      await this.fileUploader.uploadAllProjectSources(sftp, [project], remotePath, logs, () => {});
      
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
      await new Promise<void>((resolve, reject) => {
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
      
    } catch (error) {
      console.error(`❌ Ошибка развертывания Gradle монолита: ${error}`);
      return {
        project: project.name,
        success: false,
        message: `Ошибка развертывания Gradle монолита: ${error}`,
        logs
      };
    }
  }

  /**
   * Развертывает отдельный проект
   */
  private async deployProject(project: ProjectInfo): Promise<DeploymentResult> {
    console.log(`📦 Развертываем проект: ${project.name} (${project.type})`);
    
    const logs: string[] = [];
    const remotePath = `/opt/${project.name}`;
    
    try {
      // Создаем SSH соединение
      const conn = await this.sshManager.createConnection();
      logs.push(`SSH соединение установлено для ${project.name}`);
      console.log(`🔗 SSH подключение установлено для ${project.name}`);
      
      // Проверяем и устанавливаем зависимости
      console.log("🔍 Проверка и установка необходимых программ...");
      const requiredPrograms = this.dependencyManager.getRequiredPrograms([project]);
      const installCommands = this.dependencyManager.getInstallCommands(requiredPrograms, [project]);
      
      await new Promise<void>((resolve, reject) => {
        this.commandExecutor.executeSystemSetup(conn, installCommands, logs, resolve);
      });
      
      // Создаем папку для проекта
      await this.sshManager.executeCommand(conn, `mkdir -p ${remotePath}`);
      console.log(`✅ Папка создана для ${project.name}`);
      
      // Загружаем исходники проекта
      const sftp = await this.sshManager.createSFTPConnection(conn);
      await this.fileUploader.uploadAllProjectSources(sftp, [project], remotePath, logs, () => {});
      
      // Определяем команды развертывания
      const deployCommands = this.getDeployCommands(project);
      
      // Выполняем команды развертывания
      await new Promise<void>((resolve, reject) => {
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
      
    } catch (error) {
      console.error(`❌ Ошибка развертывания проекта ${project.name}: ${error}`);
      return {
        project: project.name,
        success: false,
        message: `Ошибка развертывания проекта: ${error}`,
        logs
      };
    }
  }

  /**
   * Получает команды развертывания для проекта
   */
  private getDeployCommands(project: ProjectInfo): string[] {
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
  async checkAndInstallDependencies(projects: ProjectInfo[]): Promise<DeploymentResult> {
    console.log(`🔍 Проверяем зависимости для ${projects.length} проектов...`);
    
    const logs: string[] = [];
    
    try {
      // Создаем SSH соединение
      const conn = await this.sshManager.createConnection();
      logs.push('SSH соединение установлено для проверки зависимостей');
      
      // Определяем необходимые программы
      const requiredPrograms = this.dependencyManager.getRequiredPrograms(projects);
      const installCommands = this.dependencyManager.getInstallCommands(requiredPrograms, projects);
      
      // Выполняем проверку и установку
      await new Promise<void>((resolve, reject) => {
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
      
    } catch (error) {
      console.error(`❌ Ошибка проверки зависимостей: ${error}`);
      return {
        project: 'system',
        success: false,
        message: `Ошибка проверки зависимостей: ${error}`,
        logs
      };
    }
  }
}
