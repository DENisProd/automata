"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectDocker = detectDocker;
const auto_detector_1 = require("./auto.detector");
function detectDocker(filename) {
    if (filename === 'Dockerfile' || filename.endsWith('.dockerfile')) {
        const deployObject = {
            strategy: 'docker',
            image: 'repository',
        };
        return {
            language: auto_detector_1.LanguageEnum.DOCKER,
            build: null,
            deploy: deployObject,
        };
    }
    return null;
}
