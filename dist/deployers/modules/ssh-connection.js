"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SSHConnectionManager = void 0;
const ssh2_1 = require("ssh2");
class SSHConnectionManager {
    constructor(config) {
        this.config = config;
    }
    /**
     * Создает SSH соединение с таймаутом
     */
    createConnection() {
        return new Promise((resolve, reject) => {
            const conn = new ssh2_1.Client();
            const connectTimeout = setTimeout(() => {
                reject(new Error('SSH connection timeout (30 seconds)'));
            }, 30 * 1000);
            conn.on('ready', () => {
                clearTimeout(connectTimeout);
                resolve(conn);
            });
            conn.on('error', (err) => {
                clearTimeout(connectTimeout);
                reject(err);
            });
            const connectOptions = {
                host: this.config.host,
                port: this.config.port,
                username: this.config.username,
                password: this.config.password
            };
            conn.connect(connectOptions);
        });
    }
    /**
     * Выполняет команду через SSH с таймаутом
     */
    executeCommand(conn, command, timeout = 5 * 60 * 1000) {
        return new Promise((resolve, reject) => {
            const commandTimeout = setTimeout(() => {
                reject(new Error(`Command timeout: ${command}`));
            }, timeout);
            conn.exec(command, (err, stream) => {
                if (err) {
                    clearTimeout(commandTimeout);
                    reject(err);
                    return;
                }
                let output = '';
                let error = '';
                stream.on('data', (data) => {
                    output += data.toString();
                });
                stream.stderr.on('data', (data) => {
                    error += data.toString();
                });
                stream.on('close', (code) => {
                    clearTimeout(commandTimeout);
                    resolve({ code, output, error });
                });
            });
        });
    }
    /**
     * Выполняет команду с потоковым выводом
     */
    executeCommandWithStream(conn, command, onData, timeout = 5 * 60 * 1000) {
        return new Promise((resolve, reject) => {
            const commandTimeout = setTimeout(() => {
                reject(new Error(`Command timeout: ${command}`));
            }, timeout);
            conn.exec(command, (err, stream) => {
                if (err) {
                    clearTimeout(commandTimeout);
                    reject(err);
                    return;
                }
                stream.on('data', (data) => {
                    onData(data.toString());
                });
                stream.on('close', (code) => {
                    clearTimeout(commandTimeout);
                    resolve(code);
                });
            });
        });
    }
    /**
     * Создает SFTP соединение
     */
    createSFTPConnection(conn) {
        return new Promise((resolve, reject) => {
            const sftpTimeout = setTimeout(() => {
                reject(new Error('SFTP connection timeout (30 seconds)'));
            }, 30 * 1000);
            conn.sftp((err, sftp) => {
                clearTimeout(sftpTimeout);
                if (err) {
                    reject(err);
                }
                else {
                    resolve(sftp);
                }
            });
        });
    }
    /**
     * Закрывает соединение
     */
    closeConnection(conn) {
        conn.end();
    }
}
exports.SSHConnectionManager = SSHConnectionManager;
