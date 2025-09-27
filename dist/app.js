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
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
const auto_detector_1 = __importDefault(require("./detectors/auto.detector"));
const project_collector_1 = require("./collectors/project.collector");
const build_generator_1 = require("./builders/build.generator");
const ssh_deployer_1 = require("./deployers/ssh.deployer");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
function cleanBuildScriptsDirectory(outputDir) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            if (fs_1.default.existsSync(outputDir)) {
                const files = yield fs_1.default.promises.readdir(outputDir);
                for (const file of files) {
                    const filePath = path_1.default.join(outputDir, file);
                    const stats = yield fs_1.default.promises.stat(filePath);
                    if (stats.isDirectory()) {
                        yield fs_1.default.promises.rmdir(filePath, { recursive: true });
                    }
                    else {
                        yield fs_1.default.promises.unlink(filePath);
                    }
                }
                console.log(`Очищена папка ${outputDir} (удалено ${files.length} элементов)`);
            }
            else {
                console.log(`Папка ${outputDir} не существует, создаем новую`);
            }
        }
        catch (error) {
            console.error(`❌ Ошибка при очистке папки ${outputDir}:`, error);
            throw error;
        }
    });
}
// Парсим аргументы командной строки
const args = process.argv.slice(2);
const folderPath = args[0];
const outputDir = './build-scripts'; // Всегда генерируем в build-scripts
const deployToServer = args.includes('--deploy');
const generatePipeline = args.includes('--pipeline');
const pipelineType = ((_a = args.find(arg => arg.startsWith('--pipeline='))) === null || _a === void 0 ? void 0 : _a.split('=')[1]) || 'github';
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
function run(folder) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            console.log("🔍 Определяем типы проектов...");
            const detectionResult = yield auto_detector_1.default.detect(path_1.default.resolve(folder));
            console.log("📊 Результаты детекции:");
            console.log(JSON.stringify(detectionResult, null, 2));
            console.log("\n📦 Собираем информацию о проектах...");
            const collector = new project_collector_1.ProjectCollector();
            const collectedProjects = collector.collect(detectionResult);
            console.log("📋 Собранные проекты:");
            console.log(JSON.stringify(collectedProjects, null, 2));
            console.log("\n🧹 Очищаем папку build-scripts...");
            yield cleanBuildScriptsDirectory(outputDir);
            console.log("\n🔨 Генерируем скрипты сборки...");
            const generator = new build_generator_1.BuildGenerator();
            const buildScripts = generator.generateBuildScripts(collectedProjects);
            console.log("💾 Сохраняем скрипты в папку:", outputDir);
            yield generator.saveScripts(buildScripts, outputDir);
            console.log("\n✅ Готово! Созданы следующие файлы:");
            for (const script of buildScripts) {
                console.log(`  - ${script.name} (${script.type})`);
            }
            if (deployToServer) {
                console.log("\n🌐 Развертывание на сервере...");
                const sshConfig = {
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
                const deployer = new ssh_deployer_1.SSHDeployer(sshConfig);
                const deploymentResults = yield deployer.deploy(collectedProjects.projects);
                console.log("\n📊 Результаты развертывания:");
                for (const result of deploymentResults) {
                    if (result.success) {
                        console.log(`✅ ${result.project}: ${result.message}`);
                    }
                    else {
                        console.log(`❌ ${result.project}: ${result.message}`);
                    }
                    if (!result.success && result.logs.length > 0) {
                        console.log(`📋 Логи ${result.project}:`);
                        result.logs.slice(-10).forEach((log) => {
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
        }
        catch (error) {
            console.error("❌ Ошибка:", error);
            process.exit(1);
        }
    });
}
run(folderPath).then(() => {
    console.log("\n🎉 Анализ завершен успешно!");
}).catch((error) => {
    console.error("❌ Критическая ошибка:", error);
    process.exit(1);
});
