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
exports.DependencyManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class DependencyManager {
    /**
     * Определяет необходимые программы для проектов
     */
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
                    programs.add('g++');
                    programs.add('make');
                    break;
                case 'rust':
                    programs.add('cargo');
                    break;
                default:
                    // Для неизвестных типов не добавляем программы
                    break;
            }
        }
        return Array.from(programs);
    }
    /**
     * Добавляет пакетные менеджеры для Node.js проектов
     */
    addNodejsPackageManagers(programs, project) {
        // Всегда используем npm для Node.js проектов
        programs.add('npm');
    }
    /**
     * Определяет версию Java для проектов
     */
    detectJavaVersion(projects) {
        for (const project of projects) {
            if (project.type === 'java' || project.type === 'gradle') {
                // Проверяем pom.xml для Maven проектов
                const pomPath = path.join(project.path, 'pom.xml');
                if (fs.existsSync(pomPath)) {
                    const version = this.checkPomFileForJavaVersion(pomPath, project.name);
                    if (version) {
                        console.log(`☕ Найдена версия Java ${version} в pom.xml для ${project.name}`);
                        return version;
                    }
                }
                // Проверяем build.gradle для Gradle проектов
                const gradlePath = path.join(project.path, 'build.gradle');
                if (fs.existsSync(gradlePath)) {
                    const version = this.checkGradleFileForJavaVersion(gradlePath, project.name);
                    if (version) {
                        console.log(`☕ Найдена версия Java ${version} в build.gradle для ${project.name}`);
                        return version;
                    }
                }
                // Проверяем build.gradle.kts для Kotlin Gradle проектов
                const gradleKtsPath = path.join(project.path, 'build.gradle.kts');
                if (fs.existsSync(gradleKtsPath)) {
                    const version = this.checkGradleFileForJavaVersion(gradleKtsPath, project.name);
                    if (version) {
                        console.log(`☕ Найдена версия Java ${version} в build.gradle.kts для ${project.name}`);
                        return version;
                    }
                }
            }
        }
        console.log(`☕ Версия Java не определена, используем Java 17`);
        return '17';
    }
    /**
     * Проверяет pom.xml на версию Java
     */
    checkPomFileForJavaVersion(filePath, projectName) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            // Ищем maven.compiler.source или maven.compiler.target
            const sourceMatch = content.match(/<maven\.compiler\.source>(\d+)<\/maven\.compiler\.source>/);
            const targetMatch = content.match(/<maven\.compiler\.target>(\d+)<\/maven\.compiler\.target>/);
            if (sourceMatch) {
                return sourceMatch[1];
            }
            if (targetMatch) {
                return targetMatch[1];
            }
            // Ищем в properties
            const propertiesMatch = content.match(/<java\.version>(\d+)<\/java\.version>/);
            if (propertiesMatch) {
                return propertiesMatch[1];
            }
        }
        catch (error) {
            console.warn(`⚠️ Ошибка чтения pom.xml для ${projectName}: ${error}`);
        }
        return null;
    }
    /**
     * Проверяет build.gradle на версию Java
     */
    checkGradleFileForJavaVersion(filePath, projectName) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            // Ищем sourceCompatibility или targetCompatibility
            const sourceMatch = content.match(/sourceCompatibility\s*=\s*JavaVersion\.VERSION_(\d+)/);
            const targetMatch = content.match(/targetCompatibility\s*=\s*JavaVersion\.VERSION_(\d+)/);
            if (sourceMatch) {
                return sourceMatch[1];
            }
            if (targetMatch) {
                return targetMatch[1];
            }
            // Ищем в виде строки
            const stringMatch = content.match(/sourceCompatibility\s*=\s*['"](\d+)['"]/);
            if (stringMatch) {
                return stringMatch[1];
            }
        }
        catch (error) {
            console.warn(`⚠️ Ошибка чтения build.gradle для ${projectName}: ${error}`);
        }
        return null;
    }
    /**
     * Создает команды установки программ
     */
    getInstallCommands(programs, projects) {
        const commands = [];
        // Определяем версию Java
        const javaVersion = this.detectJavaVersion(projects);
        for (const program of programs) {
            switch (program) {
                case 'java':
                    commands.push(this.getJavaInstallCommand(javaVersion));
                    break;
                case 'maven':
                    commands.push('apt-get update && apt-get install -y maven');
                    break;
                case 'gradle':
                    commands.push('apt-get update && apt-get install -y gradle');
                    break;
                case 'nodejs':
                    commands.push('curl -fsSL https://deb.nodesource.com/setup_18.x | bash - && apt-get install -y nodejs');
                    break;
                case 'npm':
                    // npm устанавливается вместе с nodejs
                    break;
                case 'python3':
                    commands.push('apt-get update && apt-get install -y python3 python3-pip');
                    break;
                case 'pip':
                    // pip устанавливается вместе с python3
                    break;
                case 'go':
                    commands.push('apt-get update && apt-get install -y golang-go');
                    break;
                case 'gcc':
                case 'g++':
                    commands.push('apt-get update && apt-get install -y build-essential');
                    break;
                case 'make':
                    // make устанавливается вместе с build-essential
                    break;
                case 'docker':
                    commands.push('curl -fsSL https://get.docker.com -o get-docker.sh && sh get-docker.sh');
                    break;
                case 'docker-compose':
                    commands.push('curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose && chmod +x /usr/local/bin/docker-compose');
                    break;
                case 'cargo':
                    commands.push('curl --proto "=https" --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y');
                    break;
            }
        }
        return commands;
    }
    /**
     * Создает команду установки Java
     */
    getJavaInstallCommand(version) {
        const javaVersionMap = {
            '8': 'openjdk-8-jdk',
            '11': 'openjdk-11-jdk',
            '17': 'openjdk-17-jdk',
            '21': 'openjdk-21-jdk'
        };
        const packageName = javaVersionMap[version] || 'openjdk-17-jdk';
        const actualVersion = version || '17';
        // Исправляем команду проверки Java - используем более надежный способ
        return `if ! java -version 2>&1 | grep -q "version \\"${actualVersion}\\""; then apt-get update && apt-get install -y ${packageName}; fi`;
    }
    /**
     * Создает команды проверки программ
     */
    getCheckCommands(programs) {
        const commands = [];
        for (const program of programs) {
            switch (program) {
                case 'java':
                    commands.push('java -version');
                    break;
                case 'maven':
                    commands.push('mvn -version');
                    break;
                case 'gradle':
                    commands.push('gradle -version');
                    break;
                case 'nodejs':
                    commands.push('node --version');
                    break;
                case 'npm':
                    commands.push('npm --version');
                    break;
                case 'python3':
                    commands.push('python3 --version');
                    break;
                case 'pip':
                    commands.push('pip --version');
                    break;
                case 'go':
                    commands.push('go version');
                    break;
                case 'gcc':
                    commands.push('gcc --version');
                    break;
                case 'g++':
                    commands.push('g++ --version');
                    break;
                case 'make':
                    commands.push('make --version');
                    break;
                case 'docker':
                    commands.push('docker --version');
                    break;
                case 'docker-compose':
                    commands.push('docker-compose --version');
                    break;
                case 'cargo':
                    commands.push('cargo --version');
                    break;
            }
        }
        return commands;
    }
}
exports.DependencyManager = DependencyManager;
