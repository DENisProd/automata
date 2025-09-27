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
exports.FileUploader = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class FileUploader {
    /**
     * Загружает все исходники проектов
     */
    uploadAllProjectSources(sftp, projects, remotePath, logs, callback) {
        return __awaiter(this, void 0, void 0, function* () {
            let completedProjects = 0;
            const totalProjects = projects.length;
            if (totalProjects === 0) {
                callback();
                return;
            }
            for (const project of projects) {
                const projectRemotePath = path.join(remotePath, project.name);
                this.uploadProjectSourceFiles(sftp, project, projectRemotePath, logs, () => {
                    completedProjects++;
                    console.log(`✅ Загружен проект ${project.name} (${completedProjects}/${totalProjects})`);
                    if (completedProjects === totalProjects) {
                        callback();
                    }
                });
            }
        });
    }
    /**
     * Загружает исходные файлы проекта
     */
    uploadProjectSourceFiles(sftp, project, remotePath, logs, callback) {
        // Сначала убеждаемся, что родительская папка существует
        sftp.mkdir(remotePath, (err) => {
            if (!err || err.code === 4 || err.code === 110) { // 4 = уже существует, 110 = EEXIST
                console.log(`✅ Родительская папка готова: ${remotePath}`);
                // Для Node.js, C++, Java и Gradle проектов загружаем прямо в корневую папку
                if (project.type === 'nodejs' || project.type === 'cpp' || project.type === 'java' || project.type === 'gradle') {
                    console.log(`📦 Загружаем всю структуру ${project.type} проекта ${project.name}...`);
                    this.uploadDirectory(sftp, project.path, remotePath, logs, () => {
                        console.log(`✅ Структура проекта загружена для ${project.name}`);
                        callback();
                    });
                }
                else {
                    // Для других типов проектов создаем папку src
                    const projectSourcePath = path.join(remotePath, 'src');
                    sftp.mkdir(projectSourcePath, (err) => {
                        if (!err || err.code === 4 || err.code === 110) { // 4 = уже существует, 110 = EEXIST
                            console.log(`✅ Папка src создана для ${project.name}`);
                            // Для других типов проектов загружаем только основные файлы
                            const projectFiles = ['pom.xml', 'package.json', 'requirements.txt', 'go.mod', 'Dockerfile', 'CMakeLists.txt'];
                            let uploadedCount = 0;
                            let totalFiles = 0;
                            // Подсчитываем общее количество файлов
                            for (const file of projectFiles) {
                                const filePath = path.join(project.path, file);
                                if (fs.existsSync(filePath)) {
                                    totalFiles++;
                                }
                            }
                            if (totalFiles === 0) {
                                console.log(`⚠️ Не найдено основных файлов проекта для ${project.name}`);
                                callback();
                                return;
                            }
                            console.log(`📁 Загружаем ${totalFiles} основных файлов для ${project.name}...`);
                            for (const file of projectFiles) {
                                const localFilePath = path.join(project.path, file);
                                const remoteFilePath = path.join(projectSourcePath, file);
                                if (fs.existsSync(localFilePath)) {
                                    sftp.fastPut(localFilePath, remoteFilePath, (err) => {
                                        uploadedCount++;
                                        if (err) {
                                            logs.push(`Ошибка загрузки ${file}: ${err.message}`);
                                            console.log(`❌ Ошибка загрузки ${file} для ${project.name}: ${err.message}`);
                                        }
                                        else {
                                            logs.push(`${file} загружен`);
                                            console.log(`✅ ${file} загружен для ${project.name}`);
                                        }
                                        if (uploadedCount === totalFiles) {
                                            console.log(`✅ Все основные файлы загружены для ${project.name}`);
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
            else {
                logs.push(`Ошибка создания родительской папки: ${err.message}`);
                console.log(`❌ Ошибка создания родительской папки для ${project.name}: ${err.message}`);
                callback();
            }
        });
    }
    /**
     * Рекурсивно загружает директорию
     */
    uploadDirectory(sftp, localPath, remotePath, logs, callback) {
        const files = fs.readdirSync(localPath);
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
        console.log(`📁 Загрузка ${filteredFiles.length} элементов из ${path.basename(localPath)} (исключено ${files.length - filteredFiles.length} служебных папок)...`);
        for (const file of filteredFiles) {
            const localFilePath = path.join(localPath, file);
            const remoteFilePath = path.join(remotePath, file);
            const stats = fs.statSync(localFilePath);
            if (stats.isDirectory()) {
                sftp.mkdir(remoteFilePath, (err) => {
                    if (!err || err.code === 4 || err.code === 110) { // 4 = уже существует, 110 = EEXIST
                        this.uploadDirectory(sftp, localFilePath, remoteFilePath, logs, () => {
                            uploadedCount++;
                            if (uploadedCount === filteredFiles.length) {
                                callback();
                            }
                        });
                    }
                    else {
                        logs.push(`Ошибка создания папки ${file}: ${err.message}`);
                        console.log(`❌ Ошибка создания папки ${file}: ${err.message}`);
                        uploadedCount++;
                        if (uploadedCount === filteredFiles.length) {
                            callback();
                        }
                    }
                });
            }
            else {
                // Добавляем таймаут для загрузки файла
                const uploadTimeout = setTimeout(() => {
                    uploadedCount++;
                    logs.push(`Таймаут загрузки ${file}`);
                    console.log(`⏳ Таймаут загрузки ${file}`);
                    if (uploadedCount === filteredFiles.length) {
                        callback();
                    }
                }, 5 * 60 * 1000); // 5 минут
                sftp.fastPut(localFilePath, remoteFilePath, (err) => {
                    clearTimeout(uploadTimeout);
                    uploadedCount++;
                    if (err) {
                        logs.push(`Ошибка загрузки ${file}: ${err.message}`);
                        console.log(`❌ Ошибка загрузки ${file}: ${err.message}`);
                    }
                    else {
                        logs.push(`${file} загружен`);
                    }
                    if (uploadedCount === filteredFiles.length) {
                        callback();
                    }
                });
            }
        }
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
     * Загружает файл на сервер
     */
    uploadFile(sftp, localFilePath, remoteFilePath, logs) {
        return new Promise((resolve, reject) => {
            // Добавляем таймаут для загрузки файла
            const uploadTimeout = setTimeout(() => {
                reject(new Error(`Таймаут загрузки файла: ${path.basename(localFilePath)}`));
            }, 5 * 60 * 1000); // 5 минут
            sftp.fastPut(localFilePath, remoteFilePath, (err) => {
                clearTimeout(uploadTimeout);
                if (err) {
                    logs.push(`Ошибка загрузки файла: ${err.message}`);
                    console.log(`❌ Ошибка загрузки файла: ${err.message}`);
                    reject(err);
                }
                else {
                    logs.push(`Файл загружен: ${path.basename(localFilePath)}`);
                    console.log(`✅ Файл загружен: ${path.basename(localFilePath)}`);
                    resolve();
                }
            });
        });
    }
}
exports.FileUploader = FileUploader;
