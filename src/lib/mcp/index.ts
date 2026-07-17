import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listClients from "./tools/list-clients";
import listHrCommunications from "./tools/list-hr-communications";
import listFollowUps from "./tools/list-follow-ups";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "pace-services-mcp",
  title: "PACE Services",
  version: "0.1.0",
  instructions:
    "Tools for PACE Services. Query the signed-in user's clients, HR communications, and follow-ups. All access is scoped by Supabase RLS.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listClients, listHrCommunications, listFollowUps],
});
