export interface ProjectInfo {
  name: string;
  path: string;
  type: string;
  buildStrategy: string;
  buildCommands: string[];
  deployCommands: string[];
}

export interface DeploymentResult {
  project: string;
  success: boolean;
  message: string;
  logs: string[];
}

export interface SSHConfig {
  host: string;
  port: number;
  username: string;
  password: string;
}

