"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectNodejs = detectNodejs;
const auto_detector_1 = require("./auto.detector");
function detectNodejs(filename) {
    if (filename === 'package.json') {
        const deployObject = {
            strategy: 'nodejs-npm',
            packageManager: 'npm',
        };
        return {
            language: auto_detector_1.LanguageEnum.NODEJS,
            build: { packageManager: 'npm' },
            deploy: deployObject,
        };
    }
    if (filename === 'yarn.lock') {
        const deployObject = {
            strategy: 'nodejs-yarn',
            packageManager: 'yarn',
        };
        return {
            language: auto_detector_1.LanguageEnum.NODEJS,
            build: { packageManager: 'yarn' },
            deploy: deployObject,
        };
    }
    if (filename === 'pnpm-lock.yaml') {
        const deployObject = {
            strategy: 'nodejs-pnpm',
            packageManager: 'pnpm',
        };
        return {
            language: auto_detector_1.LanguageEnum.NODEJS,
            build: { packageManager: 'pnpm' },
            deploy: deployObject,
        };
    }
    if (filename === 'package-lock.json') {
        const deployObject = {
            strategy: 'nodejs-npm',
            packageManager: 'npm',
        };
        return {
            language: auto_detector_1.LanguageEnum.NODEJS,
            build: { packageManager: 'npm' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.js') && !filename.endsWith('.min.js')) {
        const deployObject = {
            strategy: 'nodejs',
            packageManager: 'unknown',
        };
        return {
            language: auto_detector_1.LanguageEnum.NODEJS,
            build: { packageManager: 'unknown' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.ts') && !filename.endsWith('.d.ts')) {
        const deployObject = {
            strategy: 'nodejs-typescript',
            packageManager: 'unknown',
        };
        return {
            language: auto_detector_1.LanguageEnum.NODEJS,
            build: { packageManager: 'typescript' },
            deploy: deployObject,
        };
    }
    if (filename === 'tsconfig.json') {
        const deployObject = {
            strategy: 'nodejs-typescript',
            packageManager: 'typescript',
        };
        return {
            language: auto_detector_1.LanguageEnum.NODEJS,
            build: { packageManager: 'typescript' },
            deploy: deployObject,
        };
    }
    return null;
}
