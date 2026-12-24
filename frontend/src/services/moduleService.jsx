import http from "../utils/http";
import { encodePathSegment } from "../utils/helpers";

export const normalizeModule = (mod) => {
  if (!mod || typeof mod !== "object") return mod;
  return {
    ...mod,
    parent_id: mod.parent_id ?? mod.parentId ?? 0,
    parentId: mod.parentId ?? mod.parent_id ?? 0,
    seq_no: mod.seq_no ?? mod.seqNo,
    seqNo: mod.seqNo ?? mod.seq_no,
    is_sub_module: mod.is_sub_module ?? mod.isSubModule ?? "N",
    isSubModule: mod.isSubModule ?? mod.is_sub_module ?? "N",
    is_permission: mod.is_permission ?? mod.isPermission ?? "N",
    isPermission: mod.isPermission ?? mod.is_permission ?? "N",
    created_at: mod.created_at ?? mod.createdAt,
    createdAt: mod.createdAt ?? mod.created_at,
  };
};

const moduleService = {
  list: (parentId = null, params = {}, config = {}) => {
    const endpoint = parentId
      ? `module/list/${encodePathSegment(parentId)}`
      : "module/list";
    return http.get(endpoint, { params, ...config });
  },

  get: (uuid, config = {}) => http.get(`module/get/${encodePathSegment(uuid)}`, config),

  create: (data) => http.post("module/create", data),

  update: (uuid, data) => http.put(`module/update/${encodePathSegment(uuid)}`, data),

  delete: (uuid) => http.delete(`module/delete/${encodePathSegment(uuid)}`),

  updateStatus: (uuid, status) =>
    http.put(`module/status/${encodePathSegment(uuid)}`, { status }),

  getList: (config = {}) => http.get("module/getList", config),
};

export default moduleService;
