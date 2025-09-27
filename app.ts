import autoDetector from './detectors/auto.detector';
import { ProjectCollector } from './collectors/project.collector';
import { BuildGenerator } from './builders/build.generator';
import { SSHDeployer } from './deployers/ssh.deployer';
import { SSHConfig } from './types';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

async function cleanBuildScriptsDirectory(outputDir: string): Promise<void> {
    try {
        if (fs.existsSync(outputDir)) {
            const files = await fs.promises.readdir(outputDir);
            for (const file of files) {
                const filePath = path.join(outputDir, file);
                const stats = await fs.promises.stat(filePath);
                if (stats.isDirectory()) {
                    await fs.promises.rmdir(filePath, { recursive: true });
                } else {
                    await fs.promises.unlink(filePath);
                }
            }
            console.log(`Очищена папка ${outputDir} (удалено ${files.length} элементов)`);
        } else {
            console.log(`Папка ${outputDir} не существует, создаем новую`);
        }
    } catch (error) {
        console.error(`❌ Ошибка при очистке папки ${outputDir}:`, error);
        throw error;
    }
}

// Парсим аргументы командной строки
const args = process.argv.slice(2);
const folderPath = args[0];
const outputDir = './build-scripts'; // Всегда генерируем в build-scripts
const deployToServer = args.includes('--deploy');
const generatePipeline = args.includes('--pipeline');
const pipelineType = args.find(arg => arg.startsWith('--pipeline='))?.split('=')[1] || 'github';

if (!folderPath) {
  console.error('Укажите путь до папки как аргумент.');
  console.error('Использование: node dist/app.js <путь_к_папке> [--deploy]');
  console.error('');
  console.error('Аргументы:');
  console.error('  --deploy              Развернуть проекты на сервере через SSH');
  console.error('');
  console.error('Скрипты всегда генерируются в папку ./build-scripts');
  process.exit(1);
}

console.log("Анализируем папку:", folderPath);

async function run(folder: string) {
    try {
        console.log("🔍 Определяем типы проектов...");
        const detectionResult = await autoDetector.detect(path.resolve(folder));
        
        console.log("📊 Результаты детекции:");
        console.log(JSON.stringify(detectionResult, null, 2));
        
        console.log("\n📦 Собираем информацию о проектах...");
        const collector = new ProjectCollector();
        const collectedProjects = collector.collect(detectionResult);
        
        console.log("📋 Собранные проекты:");
        console.log(JSON.stringify(collectedProjects, null, 2));
        
        console.log("\n🧹 Очищаем папку build-scripts...");
        await cleanBuildScriptsDirectory(outputDir);
        
        console.log("\n🔨 Генерируем скрипты сборки...");
        const generator = new BuildGenerator();
        const buildScripts = generator.generateBuildScripts(collectedProjects);
        
        console.log("💾 Сохраняем скрипты в папку:", outputDir);
        await generator.saveScripts(buildScripts, outputDir);
        
        console.log("\n✅ Готово! Созданы следующие файлы:");
        for (const script of buildScripts) {
            console.log(`  - ${script.name} (${script.type})`);
        }
        
        if (deployToServer) {
            console.log("\n🌐 Развертывание на сервере...");
            
            const sshConfig: SSHConfig = {
                host: process.env.SSH_HOST || '',
                port: parseInt(process.env.SSH_PORT || '22'),
                username: process.env.SSH_USER || '',
                password: process.env.SSH_PASSWORD || ''
            };
            
            if (!sshConfig.host || !sshConfig.username || !sshConfig.password) {
                console.error("❌ Не настроены SSH параметры. Проверьте .env файл.");
                console.error("Необходимые переменные: SSH_HOST, SSH_USER, SSH_PASSWORD");
                process.exit(1);
            }
            
            const deployer = new SSHDeployer(sshConfig);
            const deploymentResults = await deployer.deploy(collectedProjects.projects);
            
            console.log("\n📊 Результаты развертывания:");
            for (const result of deploymentResults) {
                if (result.success) {
                    console.log(`✅ ${result.project}: ${result.message}`);
                } else {
                    console.log(`❌ ${result.project}: ${result.message}`);
                }
                
                if (!result.success && result.logs.length > 0) {
                    console.log(`📋 Логи ${result.project}:`);
                    result.logs.slice(-10).forEach((log: string) => {
                        console.log(`   ${log.trim()}`);
                    });
                }
            }
        }
        
        console.log(`\n📈 Сводка:`);
        console.log(`  Всего проектов: ${collectedProjects.summary.total}`);
        for (const [type, count] of Object.entries(collectedProjects.summary.byType)) {
            console.log(`  ${type}: ${count}`);
        }
        
    } catch (error) {
        console.error("❌ Ошибка:", error);
        process.exit(1);
    }
}

run(folderPath).then(() => {
    console.log("\n🎉 Анализ завершен успешно!");
}).catch((error) => {
    console.error("❌ Критическая ошибка:", error);
    process.exit(1);
});