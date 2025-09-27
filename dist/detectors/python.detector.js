"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectPython = detectPython;
const auto_detector_1 = require("./auto.detector");
function detectPython(filename) {
    if (filename === 'requirements.txt') {
        const deployObject = {
            strategy: 'python-pip',
            packageManager: 'pip',
        };
        return {
            language: auto_detector_1.LanguageEnum.PYTHON,
            build: { packageManager: 'pip' },
            deploy: deployObject,
        };
    }
    if (filename === 'pyproject.toml') {
        const deployObject = {
            strategy: 'python-poetry',
            packageManager: 'poetry',
        };
        return {
            language: auto_detector_1.LanguageEnum.PYTHON,
            build: { packageManager: 'poetry' },
            deploy: deployObject,
        };
    }
    if (filename === 'Pipfile') {
        const deployObject = {
            strategy: 'python-pipenv',
            packageManager: 'pipenv',
        };
        return {
            language: auto_detector_1.LanguageEnum.PYTHON,
            build: { packageManager: 'pipenv' },
            deploy: deployObject,
        };
    }
    if (filename === 'environment.yml' || filename === 'conda.yml') {
        const deployObject = {
            strategy: 'python-conda',
            packageManager: 'conda',
        };
        return {
            language: auto_detector_1.LanguageEnum.PYTHON,
            build: { packageManager: 'conda' },
            deploy: deployObject,
        };
    }
    if (filename === 'setup.py') {
        const deployObject = {
            strategy: 'python-setuptools',
            packageManager: 'setuptools',
        };
        return {
            language: auto_detector_1.LanguageEnum.PYTHON,
            build: { packageManager: 'setuptools' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.py')) {
        const deployObject = {
            strategy: 'python',
            packageManager: 'unknown',
        };
        return {
            language: auto_detector_1.LanguageEnum.PYTHON,
            build: { packageManager: 'unknown' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.ipynb')) {
        const deployObject = {
            strategy: 'python-jupyter',
            packageManager: 'jupyter',
        };
        return {
            language: auto_detector_1.LanguageEnum.PYTHON,
            build: { packageManager: 'jupyter' },
            deploy: deployObject,
        };
    }
    return null;
}
