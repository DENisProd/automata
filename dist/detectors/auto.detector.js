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
exports.LanguageEnum = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const docker_detector_1 = require("./docker.detector");
const java_detector_1 = require("./java.detector");
const python_detector_1 = require("./python.detector");
const nodejs_detector_1 = require("./nodejs.detector");
const go_detector_1 = require("./go.detector");
const cpp_detector_1 = require("./cpp.detector");
var LanguageEnum;
(function (LanguageEnum) {
    LanguageEnum[LanguageEnum["DOCKER"] = 0] = "DOCKER";
    LanguageEnum[LanguageEnum["JAVA"] = 1] = "JAVA";
    LanguageEnum[LanguageEnum["PYTHON"] = 2] = "PYTHON";
    LanguageEnum[LanguageEnum["NODEJS"] = 3] = "NODEJS";
    LanguageEnum[LanguageEnum["GO"] = 4] = "GO";
    LanguageEnum[LanguageEnum["CPP"] = 5] = "CPP";
})(LanguageEnum || (exports.LanguageEnum = LanguageEnum = {}));
function detect(directoryPath_1) {
    return __awaiter(this, arguments, void 0, function* (directoryPath, depth = 0) {
        if (depth > 2)
            return [];
        try {
            const files = yield fs_1.default.promises.readdir(directoryPath);
            let result = [];
            let detectedLanguages = new Set();
            for (const file of files) {
                const filePath = path_1.default.join(directoryPath, file);
                const stats = yield fs_1.default.promises.stat(filePath);
                if (stats.isFile()) {
                    const dockerResult = (0, docker_detector_1.detectDocker)(file);
                    const javaResult = (0, java_detector_1.detectJava)(file);
                    const pythonResult = (0, python_detector_1.detectPython)(file);
                    const nodejsResult = (0, nodejs_detector_1.detectNodejs)(file);
                    const goResult = (0, go_detector_1.detectGo)(file);
                    const cppResult = (0, cpp_detector_1.detectCpp)(file);
                    if (dockerResult)
                        detectedLanguages.add('docker');
                    if (javaResult)
                        detectedLanguages.add('java');
                    if (pythonResult)
                        detectedLanguages.add('python');
                    if (nodejsResult)
                        detectedLanguages.add('nodejs');
                    if (goResult)
                        detectedLanguages.add('go');
                    if (cppResult)
                        detectedLanguages.add('cpp');
                }
                else if (stats.isDirectory()) {
                    // Рекурсивно ищем в подпапкахи
                    const subResults = yield detect(filePath, depth + 1);
                    result = result.concat(subResults);
                }
            }
            // Определяем тип приложения
            let appType = 'unknown';
            if (detectedLanguages.size > 0) {
                // Приоритет: Docker > Java > Python > Node.js > Go > C++
                if (detectedLanguages.has('docker')) {
                    appType = 'docker';
                }
                else if (detectedLanguages.has('java')) {
                    appType = 'java';
                }
                else if (detectedLanguages.has('python')) {
                    appType = 'python';
                }
                else if (detectedLanguages.has('nodejs')) {
                    appType = 'nodejs';
                }
                else if (detectedLanguages.has('go')) {
                    appType = 'go';
                }
                else if (detectedLanguages.has('cpp')) {
                    appType = 'cpp';
                }
            }
            result.unshift({ folder: directoryPath, type: appType });
            return result;
        }
        catch (error) {
            throw new Error(`Ошибка чтения директории: ${error}`);
        }
    });
}
exports.default = {
    detect
};
