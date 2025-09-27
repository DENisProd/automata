import { Client } from 'ssh2';
import * as fs from 'fs';
import * as path from 'path';
import { ProjectInfo } from '../../types';

export class CommandExecutor {
  /**
   * Выполняет команды развертывания
   */
  executeDeployCommands(
    conn: Client,
    project: ProjectInfo,
    remotePath: string,
    commands: string[],
    logs: string[],
    resolve: (result: any) => void
  ): void {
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
    } else if (command.includes('prisma migrate')) {
      console.log(`🗄️ [${project.name}] Выполняем миграции базы данных...`);
      logs.push(`Выполняем миграции базы данных: ${command}`);
    } else if (command.includes('npm run build')) {
      console.log(`🔨 [${project.name}] Собираем проект...`);
      logs.push(`Собираем проект: ${command}`);
    } else if (command.includes('npm start')) {
      console.log(`🚀 [${project.name}] Запускаем приложение...`);
      logs.push(`Запускаем приложение: ${command}`);
    } else {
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
    }, 15 * 60 * 1000); // 15 минут
    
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
      
      stream.on('data', (data: Buffer) => {
        const output = data.toString();
        
        // Специальная обработка для npm команд
        if (command.includes('npm')) {
          console.log(`📦 [${project.name}] ${output.trim()}`);
        } else {
          console.log(`🔧 [${project.name}] ${output.trim()}`);
        }
        
        process.stdout.write(output);
        logs.push(output);
      });
      
      stream.on('close', (code: number) => {
        clearTimeout(commandTimeout);
        
        if (code === 0) {
          // Специальные сообщения об успешном завершении команд
          if (command.includes('npm install')) {
            console.log(`✅ [${project.name}] Зависимости установлены успешно`);
          } else if (command.includes('prisma migrate')) {
            console.log(`✅ [${project.name}] Миграции базы данных выполнены успешно`);
          } else if (command.includes('npm run build')) {
            console.log(`✅ [${project.name}] Проект собран успешно`);
          } else if (command.includes('npm start')) {
            console.log(`✅ [${project.name}] Приложение запущено успешно`);
          } else {
            console.log(`✅ [${project.name}] Команда выполнена успешно: ${command}`);
          }
          
          // Выполняем следующую команду
          this.executeDeployCommands(conn, project, remotePath, remainingCommands, logs, resolve);
        } else {
          // Специальная обработка ошибок для разных типов команд
          let errorMessage = `Команда завершена с ошибкой (код ${code}): ${command}`;
          
             if (command.includes('gradle') && code === 1) {
               errorMessage = `Gradle сборка завершилась с ошибкой. Проверьте зависимости и конфигурацию проекта.`;
             } else if (command.includes('mvn') && code === 1) {
               // Специальная обработка для Maven проектов с отсутствующими модулями
               if (logs.some(log => log.includes('Child module') && log.includes('does not exist'))) {
                 errorMessage = `Maven проект имеет отсутствующие дочерние модули. Попробуйте собрать только основные модули или проверьте структуру проекта.`;
               } else {
                 errorMessage = `Maven сборка завершилась с ошибкой. Проверьте pom.xml и зависимости.`;
               }
             } else if (command.includes('npm') && code === 1) {
               errorMessage = `npm команда завершилась с ошибкой. Проверьте package.json и зависимости.`;
             }
          
          console.log(`❌ [${project.name}] ${errorMessage}`);
          // Если команда завершилась с ошибкой, прекращаем выполнение
          resolve({
            project: project.name,
            success: false,
            message: errorMessage,
            logs
          });
        }
      });
    });
  }

  /**
   * Определяет путь выполнения команд
   */
  private getExecutionPath(project: ProjectInfo, remotePath: string): string {
    // Для служебных папок (например, .next, node_modules, src) 
    // выполняем команды в родительской папке, где находится package.json
    const excludedFolders = ['.next', 'node_modules', 'src', 'dist', 'build', 'public', 'components'];
    
    if (excludedFolders.includes(project.name)) {
      // Возвращаем родительскую папку
      return path.dirname(remotePath);
    }
    
    // Для проектов, которые загружаются полностью (Java, Gradle, Node.js, C++),
    // файлы находятся в подпапке с именем проекта
    const fullStructureProjects = ['java', 'gradle', 'nodejs', 'cpp'];
    if (fullStructureProjects.includes(project.type)) {
      return path.join(remotePath, project.name);
    }
    
    // Для обычных проектов используем текущий путь
    return remotePath;
  }

  /**
   * Выполняет системные команды установки
   */
  executeSystemSetup(
    conn: Client,
    commands: string[],
    logs: string[],
    resolve: (result: any) => void
  ): void {
    if (commands.length === 0) {
      resolve({
        project: 'system',
        success: true,
        message: 'Система готова',
        logs
      });
      return;
    }
    
    const command = commands[0];
    const remainingCommands = commands.slice(1);
    
    console.log(`🔧 Выполняем системную команду: ${command}`);
    logs.push(`Выполняем: ${command}`);
    
    const commandTimeout = setTimeout(() => {
      resolve({
        project: 'system',
        success: false,
        message: `Таймаут выполнения системной команды: ${command}`,
        logs
      });
    }, 10 * 60 * 1000); // 10 минут
    
    conn.exec(command, (err, stream) => {
      if (err) {
        clearTimeout(commandTimeout);
        console.log(`❌ Ошибка выполнения системной команды: ${err.message}`);
        resolve({
          project: 'system',
          success: false,
          message: `Ошибка выполнения системной команды: ${err.message}`,
          logs
        });
        return;
      }
      
      stream.on('data', (data: Buffer) => {
        const output = data.toString();
        console.log(`🔧 ${output.trim()}`);
        logs.push(output);
      });
      
      stream.on('close', (code: number) => {
        clearTimeout(commandTimeout);
        
        if (code === 0) {
          console.log(`✅ Системная команда выполнена успешно: ${command}`);
          // Выполняем следующую команду
          this.executeSystemSetup(conn, remainingCommands, logs, resolve);
        } else {
          console.log(`❌ Системная команда завершена с ошибкой (код ${code}): ${command}`);
          resolve({
            project: 'system',
            success: false,
            message: `Системная команда завершена с ошибкой (код ${code}): ${command}`,
            logs
          });
        }
      });
    });
  }

  /**
   * Выполняет системные команды с keep-alive
   */
  executeSystemSetupKeepAlive(
    conn: Client,
    commands: string[],
    logs: string[],
    callback: () => void
  ): void {
    if (commands.length === 0) {
      callback();
      return;
    }
    
    const command = commands[0];
    const remainingCommands = commands.slice(1);
    
    console.log(`🔧 Выполняем системную команду: ${command}`);
    logs.push(`Выполняем: ${command}`);
    
    const commandTimeout = setTimeout(() => {
      console.log(`⏳ Таймаут системной команды: ${command}`);
      callback();
    }, 10 * 60 * 1000); // 10 минут
    
    conn.exec(command, (err, stream) => {
      if (err) {
        clearTimeout(commandTimeout);
        console.log(`❌ Ошибка выполнения системной команды: ${err.message}`);
        callback();
        return;
      }
      
      stream.on('data', (data: Buffer) => {
        const output = data.toString();
        console.log(`🔧 ${output.trim()}`);
        logs.push(output);
      });
      
      stream.on('close', (code: number) => {
        clearTimeout(commandTimeout);
        
        if (code === 0) {
          console.log(`✅ Системная команда выполнена успешно: ${command}`);
        } else {
          console.log(`❌ Системная команда завершена с ошибкой (код ${code}): ${command}`);
        }
        
        // Выполняем следующую команду
        this.executeSystemSetupKeepAlive(conn, remainingCommands, logs, callback);
      });
    });
  }

  /**
   * Получает команды развертывания для Node.js проектов
   */
  getNodejsDeployCommands(project: ProjectInfo): string[] {
    console.log(`📦 Используем npm для ${project.name}`);
    
    const commands = ['npm install'];
    
    // Проверяем наличие Prisma
    const packageJsonPath = path.join(project.path, 'package.json');
    const prismaSchemaPath = path.join(project.path, 'prisma', 'schema.prisma');
    
    if (fs.existsSync(packageJsonPath)) {
      try {
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
        const hasPrisma = packageJson.dependencies?.prisma || 
                         packageJson.devDependencies?.prisma ||
                         fs.existsSync(prismaSchemaPath);
        
        if (hasPrisma) {
          console.log(`🗄️ [${project.name}] Обнаружен Prisma, добавляем migrate`);
          commands.push('npx prisma migrate deploy');
        }
      } catch (error) {
        console.warn(`⚠️ [${project.name}] Ошибка чтения package.json: ${error}`);
      }
    }
    
    commands.push('npm run build', 'npm start');
    return commands;
  }
}
