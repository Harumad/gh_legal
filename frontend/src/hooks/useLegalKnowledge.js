import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../service/api";

const invalidateLegalKnowledge = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: ["legal-sources"] });
  queryClient.invalidateQueries({ queryKey: ["legal-knowledge"] });
};

export const useLegalSourcesAdmin = () =>
  useQuery({
    queryKey: ["legal-sources", "admin"],
    queryFn: () => api.legalSources.list(),
    retry: 1,
  });

export const useLegalSourceChunks = (sourceId) =>
  useQuery({
    queryKey: ["legal-sources", "chunks", sourceId],
    queryFn: () => api.legalSources.chunks(sourceId),
    enabled: Boolean(sourceId),
    retry: 1,
  });

export const usePublishedLegalSources = () =>
  useQuery({
    queryKey: ["legal-knowledge", "sources"],
    queryFn: () => api.legalSources.published(),
    retry: 1,
  });

export const useLegalSourceScope = () =>
  useQuery({
    queryKey: ["legal-knowledge", "scope"],
    queryFn: () => api.legalSources.getScope(),
    retry: 1,
  });

export const useSetLegalSourceScope = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabledSourceIds) => api.legalSources.setScope(enabledSourceIds),
    onSuccess: (data) => {
      queryClient.setQueryData(["legal-knowledge", "scope"], data);
      queryClient.invalidateQueries({ queryKey: ["legal-knowledge", "search"] });
    },
  });
};

export const useLegalKnowledgeSearch = (payload, enabled = false) =>
  useQuery({
    queryKey: ["legal-knowledge", "search", payload],
    queryFn: () => api.legalSources.search(payload),
    enabled,
    retry: 1,
  });

const useKnowledgeMutation = (mutationFn, onSuccessMessage) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      invalidateLegalKnowledge(queryClient);
      if (onSuccessMessage) onSuccessMessage();
    },
  });
};

export const useSeedLegalSources = () =>
  useKnowledgeMutation(() => api.legalSources.seedReference());

export const useCreateLegalSource = () =>
  useKnowledgeMutation((data) => api.legalSources.create(data));

export const useIngestLegalSource = () =>
  useKnowledgeMutation(({ id, text }) => api.legalSources.ingest(id, text));

export const usePublishLegalSource = () =>
  useKnowledgeMutation((id) => api.legalSources.publish(id));

export const useDeprecateLegalSource = () =>
  useKnowledgeMutation((id) => api.legalSources.deprecate(id));
