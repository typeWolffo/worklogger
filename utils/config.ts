export type Environment = {
  name: string;
  frontend: string;
  api: string;
};

export const ENVIRONMENTS: Environment[] = [
  {
    name: 'local',
    frontend: import.meta.env.WXT_PUBLIC_LOCAL_FRONTEND,
    api: import.meta.env.WXT_PUBLIC_LOCAL_API,
  },
  {
    name: 'deployed',
    frontend: import.meta.env.WXT_PUBLIC_DEPLOYED_FRONTEND,
    api: import.meta.env.WXT_PUBLIC_DEPLOYED_API,
  },
];

export const DEFAULT_HAPPIX = 3;
