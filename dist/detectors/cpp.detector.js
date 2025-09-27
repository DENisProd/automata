"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectCpp = detectCpp;
const auto_detector_1 = require("./auto.detector");
function detectCpp(filename) {
    if (filename === 'CMakeLists.txt') {
        const deployObject = {
            strategy: 'cpp-cmake',
            buildTool: 'cmake',
        };
        return {
            language: auto_detector_1.LanguageEnum.CPP,
            build: { buildTool: 'cmake' },
            deploy: deployObject,
        };
    }
    if (filename === 'Makefile' || filename === 'makefile') {
        const deployObject = {
            strategy: 'cpp-make',
            buildTool: 'make',
        };
        return {
            language: auto_detector_1.LanguageEnum.CPP,
            build: { buildTool: 'make' },
            deploy: deployObject,
        };
    }
    if (filename === 'Configure') {
        const deployObject = {
            strategy: 'cpp-openssl',
            buildTool: 'openssl',
        };
        return {
            language: auto_detector_1.LanguageEnum.CPP,
            build: { buildTool: 'openssl' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.vcxproj')) {
        const deployObject = {
            strategy: 'cpp-msbuild',
            buildTool: 'msbuild',
        };
        return {
            language: auto_detector_1.LanguageEnum.CPP,
            build: { buildTool: 'msbuild' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.sln')) {
        const deployObject = {
            strategy: 'cpp-msbuild',
            buildTool: 'msbuild',
        };
        return {
            language: auto_detector_1.LanguageEnum.CPP,
            build: { buildTool: 'msbuild' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.cpp') || filename.endsWith('.cxx') || filename.endsWith('.cc')) {
        const deployObject = {
            strategy: 'cpp',
            buildTool: 'unknown',
        };
        return {
            language: auto_detector_1.LanguageEnum.CPP,
            build: { buildTool: 'unknown' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.hpp') || filename.endsWith('.hxx') || filename.endsWith('.hh')) {
        const deployObject = {
            strategy: 'cpp',
            buildTool: 'unknown',
        };
        return {
            language: auto_detector_1.LanguageEnum.CPP,
            build: { buildTool: 'unknown' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.c')) {
        const deployObject = {
            strategy: 'cpp',
            buildTool: 'unknown',
        };
        return {
            language: auto_detector_1.LanguageEnum.CPP,
            build: { buildTool: 'unknown' },
            deploy: deployObject,
        };
    }
    return null;
}
