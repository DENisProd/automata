"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectGo = detectGo;
const auto_detector_1 = require("./auto.detector");
function detectGo(filename) {
    if (filename === 'go.mod') {
        const deployObject = {
            strategy: 'go-modules',
            buildTool: 'go-modules',
        };
        return {
            language: auto_detector_1.LanguageEnum.GO,
            build: { buildTool: 'go-modules' },
            deploy: deployObject,
        };
    }
    if (filename === 'go.sum') {
        const deployObject = {
            strategy: 'go-modules',
            buildTool: 'go-modules',
        };
        return {
            language: auto_detector_1.LanguageEnum.GO,
            build: { buildTool: 'go-modules' },
            deploy: deployObject,
        };
    }
    if (filename === 'Gopkg.toml') {
        const deployObject = {
            strategy: 'go-dep',
            buildTool: 'dep',
        };
        return {
            language: auto_detector_1.LanguageEnum.GO,
            build: { buildTool: 'dep' },
            deploy: deployObject,
        };
    }
    if (filename === 'Gopkg.lock') {
        const deployObject = {
            strategy: 'go-dep',
            buildTool: 'dep',
        };
        return {
            language: auto_detector_1.LanguageEnum.GO,
            build: { buildTool: 'dep' },
            deploy: deployObject,
        };
    }
    if (filename === 'glide.yaml') {
        const deployObject = {
            strategy: 'go-glide',
            buildTool: 'glide',
        };
        return {
            language: auto_detector_1.LanguageEnum.GO,
            build: { buildTool: 'glide' },
            deploy: deployObject,
        };
    }
    if (filename === 'glide.lock') {
        const deployObject = {
            strategy: 'go-glide',
            buildTool: 'glide',
        };
        return {
            language: auto_detector_1.LanguageEnum.GO,
            build: { buildTool: 'glide' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.go')) {
        const deployObject = {
            strategy: 'go',
            buildTool: 'unknown',
        };
        return {
            language: auto_detector_1.LanguageEnum.GO,
            build: { buildTool: 'unknown' },
            deploy: deployObject,
        };
    }
    return null;
}
