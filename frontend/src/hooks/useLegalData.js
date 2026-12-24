import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../service/api";

const useLegalList = (resource, params) =>
  useQuery({
    queryKey: ["legal", resource, params],
    queryFn: () => api.legal.list(resource, params),
    retry: 1,
  });

export const useLegalClients = (params = {}) => useLegalList("clients", params);
export const useLegalMatters = (params = {}) => useLegalList("matters", params);
export const useLegalDocuments = (params = {}) => useLegalList("documents", params);
export const useLegalEvents = (params = {}) => useLegalList("events", params);
export const useLegalConflicts = (params = {}) => useLegalList("conflict-checks", params);
export const useLegalAuditLog = (params = {}) => useLegalList("audit-log", params);
export const useCaseIntelligence = (params = {}) => useLegalList("case-intelligence", params);
export const useArgumentBuilder = (params = {}) => useLegalList("argument-builder", params);
export const useLegalResource = (resource, params = { limit: 500 }) => useLegalList(resource, params);

export const useLegalSummary = () =>
  useQuery({
    queryKey: ["legal", "summary"],
    queryFn: () => api.legal.summary(),
    retry: 1,
  });

export const useMatterWorkspace = (matterId) =>
  useQuery({
    queryKey: ["legal", "matter-workspace", matterId],
    queryFn: () => api.legal.matterWorkspace(matterId),
    enabled: Boolean(matterId),
    retry: 1,
  });

export const useMatterMemory = (matterId) =>
  useQuery({
    queryKey: ["legal", "matter-memory", matterId],
    queryFn: () => api.legal.matterMemory.list(matterId),
    enabled: Boolean(matterId),
    retry: 1,
  });

export const useMatterMemoryMutation = (matterId) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data, method }) => {
      if (method === "delete") return api.legal.matterMemory.remove(id);
      if (method === "update") return api.legal.matterMemory.update(id, data);
      return api.legal.matterMemory.create(matterId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["legal"] });
    },
  });
};

export const useDocumentUpload = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData) => api.legal.uploadDocument(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["legal"] });
    },
  });
};

export const useCourtForms = () =>
  useQuery({
    queryKey: ["legal", "court-forms"],
    queryFn: () => api.legal.courtForms(),
    retry: 1,
  });

export const useCourtFormWorkspaceCopy = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => api.legal.createCourtFormWorkspace(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["legal"] });
    },
  });
};

export const useMatterDocumentSearch = () =>
  useMutation({
    mutationFn: ({ matterId, query, limit = 8 }) =>
      api.legal.searchMatterDocuments(matterId, query, limit),
  });

export const useLegalMutation = (resource) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data, method }) => {
      if (method === "delete") return api.legal.remove(resource, id);
      if (method === "update") return api.legal.update(resource, id, data);
      return api.legal.create(resource, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["legal"] });
    },
  });
};

export const useWorkspaceMutation = (resource) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data, method }) => {
      if (method === "delete") return api.legal.remove(resource, id);
      if (method === "update") return api.legal.update(resource, id, { data });
      return api.legal.create(resource, { data });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["legal"] });
    },
  });
};

export const useConflictCheck = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => api.legal.create("conflict-checks", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["legal"] });
    },
  });
};

export const useCaseIntelligenceMutation = () => useLegalMutation("case-intelligence");
export const useArgumentBuilderMutation = () => useLegalMutation("argument-builder");
