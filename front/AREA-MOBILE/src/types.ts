export type Execution = {
  id: number;
  status: "success" | "failed" | "running";
  date: string;
  summary: string;
};

export type Workflow = {
  id: number;
  name: string;
  description: string;
  service: string;
  enabled: boolean;
  lastRun: string;
  executions: Execution[];
  nodes: {
    id: number;
    type: "trigger" | "reaction" | "condition";
    key?: string;
  }[];
};
