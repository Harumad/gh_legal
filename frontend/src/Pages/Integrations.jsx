import { Navigate } from "react-router-dom";

/* The sidebar's Integrations entry lands here. fullapp keeps a single source of
   truth for channel setup - this route redirects to the Channels tab of
   Settings, where the channel cards and their configuration dialogs live. */
export default function Integrations() {
  return <Navigate to="/settings?tab=channels" replace />;
}
