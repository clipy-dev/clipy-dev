/**
 * Global, cross-cutting TypeScript types for Clipy.dev.
 *
 * Entity row types (User, Project, Deployment, EnvVariable, …) are inferred
 * directly from the Drizzle schema and re-exported here for convenience so that
 * UI/code can import them from a single place without reaching into `@/db`.
 */
export type {
  User,
  NewUser,
  Plan,
  Project,
  NewProject,
  Framework,
  Deployment,
  NewDeployment,
  DeploymentStatus,
  DeploymentSource,
  EnvVariable,
  NewEnvVariable,
  EnvironmentTarget,
} from "@/db/schema";

/** Standard JSON error envelope returned by Clipy API routes. */
export interface ApiError {
  error: string;
}

/** Successful ZIP-upload deployment response. */
export interface UploadDeploymentResponse {
  deploymentId: string;
  status: "ready";
  url: string;
  storagePath: string;
  files: number;
  totalBytes: number;
}
