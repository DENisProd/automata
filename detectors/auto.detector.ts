import fs from 'fs';
import path from 'path';
import { detectDocker } from './docker.detector';
import { detectJava } from './java.detector';
import { detectPython } from './python.detector';
import { detectNodejs } from './nodejs.detector';
import { detectGo } from './go.detector';
import { detectCpp } from './cpp.detector';

export enum LanguageEnum {
    DOCKER,
    JAVA,
    PYTHON,
    NODEJS,
    GO,
    CPP,
}

export interface ProjectDeploy {
    strategy: string,
}

export interface ProjectBuild {
    language: LanguageEnum,
    build: any,
    deploy: ProjectDeploy
}


export interface FolderAnalysis {
  folder: string;
  type: string;
}

async function detect(directoryPath: string, depth: number = 0): Promise<FolderAnalysis[]> {
  if (depth > 2) return [];
  try {
    const files = await fs.promises.readdir(directoryPath);
    let result: FolderAnalysis[] = [];
    let detectedLanguages = new Set<string>();

    for (const file of files) {
      const filePath = path.join(directoryPath, file);
      const stats = await fs.promises.stat(filePath);

      if (stats.isFile()) {
        const dockerResult = detectDocker(file);
        const javaResult = detectJava(file);
        const pythonResult = detectPython(file);
        const nodejsResult = detectNodejs(file);
        const goResult = detectGo(file);
        const cppResult = detectCpp(file);

        if (dockerResult) detectedLanguages.add('docker');
        if (javaResult) detectedLanguages.add('java');
        if (pythonResult) detectedLanguages.add('python');
        if (nodejsResult) detectedLanguages.add('nodejs');
        if (goResult) detectedLanguages.add('go');
        if (cppResult) detectedLanguages.add('cpp');
      } else if (stats.isDirectory()) {
        // Рекурсивно ищем в подпапкахи
        const subResults = await detect(filePath, depth + 1);
        result = result.concat(subResults);
      }
    }

    // Определяем тип приложения
    let appType = 'unknown';
    if (detectedLanguages.size > 0) {
      // Приоритет: Docker > Java > Python > Node.js > Go > C++
      if (detectedLanguages.has('docker')) {
        appType = 'docker';
      } else if (detectedLanguages.has('java')) {
        appType = 'java';
      } else if (detectedLanguages.has('python')) {
        appType = 'python';
      } else if (detectedLanguages.has('nodejs')) {
        appType = 'nodejs';
      } else if (detectedLanguages.has('go')) {
        appType = 'go';
      } else if (detectedLanguages.has('cpp')) {
        appType = 'cpp';
      }
    }

    result.unshift({ folder: directoryPath, type: appType });
    return result;
  } catch (error) {
    throw new Error(`Ошибка чтения директории: ${error}`);
  }
}

export default {
  detect
}