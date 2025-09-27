import { Client } from 'ssh2';
import { ProjectInfo, DeploymentResult } from '../../types';

export interface SSHConnectionConfig {
  host: string;
  port: number;
  username: string;
  password: string;
}

export class SSHConnectionManager {
  constructor(private config: SSHConnectionConfig) {}

  /**
   * Создает SSH соединение с таймаутом
   */
  createConnection(): Promise<Client> {
    return new Promise((resolve, reject) => {
      const conn = new Client();
      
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

      const connectOptions: any = {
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
  executeCommand(
    conn: Client, 
    command: string, 
    timeout: number = 5 * 60 * 1000
  ): Promise<{ code: number; output: string; error: string }> {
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

        stream.on('data', (data: Buffer) => {
          output += data.toString();
        });

        stream.stderr.on('data', (data: Buffer) => {
          error += data.toString();
        });

        stream.on('close', (code: number) => {
          clearTimeout(commandTimeout);
          resolve({ code, output, error });
        });
      });
    });
  }

  /**
   * Выполняет команду с потоковым выводом
   */
  executeCommandWithStream(
    conn: Client,
    command: string,
    onData: (data: string) => void,
    timeout: number = 5 * 60 * 1000
  ): Promise<number> {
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

        stream.on('data', (data: Buffer) => {
          onData(data.toString());
        });

        stream.on('close', (code: number) => {
          clearTimeout(commandTimeout);
          resolve(code);
        });
      });
    });
  }

  /**
   * Создает SFTP соединение
   */
  createSFTPConnection(conn: Client): Promise<any> {
    return new Promise((resolve, reject) => {
      const sftpTimeout = setTimeout(() => {
        reject(new Error('SFTP connection timeout (30 seconds)'));
      }, 30 * 1000);

      conn.sftp((err, sftp) => {
        clearTimeout(sftpTimeout);
        if (err) {
          reject(err);
        } else {
          resolve(sftp);
        }
      });
    });
  }

  /**
   * Закрывает соединение
   */
  closeConnection(conn: Client): void {
    conn.end();
  }
}

