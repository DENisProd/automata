"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectJava = detectJava;
const auto_detector_1 = require("./auto.detector");
function detectJava(filename) {
    if (filename === 'pom.xml') {
        const deployObject = {
            strategy: 'java-maven',
            buildTool: 'maven',
        };
        return {
            language: auto_detector_1.LanguageEnum.JAVA,
            build: { buildTool: 'maven' },
            deploy: deployObject,
        };
    }
    if (filename === 'build.gradle' || filename === 'build.gradle.kts') {
        const deployObject = {
            strategy: 'java-gradle',
            buildTool: 'gradle',
        };
        return {
            language: auto_detector_1.LanguageEnum.JAVA,
            build: { buildTool: 'gradle' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.java')) {
        const deployObject = {
            strategy: 'java',
            buildTool: 'unknown',
        };
        return {
            language: auto_detector_1.LanguageEnum.JAVA,
            build: { buildTool: 'unknown' },
            deploy: deployObject,
        };
    }
    if (filename.endsWith('.jar')) {
        const deployObject = {
            strategy: 'java-jar',
            buildTool: 'jar',
        };
        return {
            language: auto_detector_1.LanguageEnum.JAVA,
            build: { buildTool: 'jar' },
            deploy: deployObject,
        };
    }
    return null;
}
