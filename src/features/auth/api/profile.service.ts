import apiClient from "@/lib/api-client";
import { withLogging } from "@/lib/service-utils";
import { deleteStorageFileByUrl, uploadStorageFile } from "@/lib/storage-utils";
import { blobToDataUrl, compressImage } from "@/lib/image-utils";
import type { User } from "../types/auth.types";

const SERVICE_NAME = "ProfileService";

/** Firestore caps a single document at 1 MiB; keep inline avatars well under it. */
const MAX_INLINE_AVATAR_CHARS = 600_000;

const isDataUrl = (url?: string | null) => Boolean(url?.startsWith("data:"));

export interface UpdateProfileRequest {
  name: string;
  nameAr: string;
  avatarFile?: File | null;
  avatarUrl?: string | null;
}

export const ProfileService = {
  /**
   * Upload avatar to storage and return URL.
   */
  async uploadAvatar(userId: string, file: File): Promise<string> {
    return withLogging(SERVICE_NAME, "uploadAvatar", (async () => {
      const compressed = await compressImage(file, { maxSize: 512, quality: 0.82 });
      const ext = compressed.type === "image/jpeg" ? "jpg" : (file.name.split(".").pop() ?? "jpg");
      const path = `avatars/${userId}/avatar_${Date.now()}.${ext}`;
      const url = await uploadStorageFile(path, compressed, compressed.type);

      // Storage is unavailable and we got an inline data URL back: shrink it
      // further so it always fits inside the user document.
      if (isDataUrl(url) && url.length > MAX_INLINE_AVATAR_CHARS) {
        const thumb = await compressImage(file, { maxSize: 192, quality: 0.7 });
        return await blobToDataUrl(thumb);
      }
      return url;
    })());
  },

  /**
   * Clear the avatar via the NestJS profile endpoint.
   */
  async removeAvatar(currentAvatarUrl?: string | null): Promise<void> {
    return withLogging(SERVICE_NAME, "removeAvatar", (async () => {
      await deleteStorageFileByUrl(currentAvatarUrl);
      await apiClient.patch("/auth/profile", { avatar: "" });
    })());
  },

  /**
   * Update display name + avatar via the NestJS REST API.
   */
  async updateProfile(data: UpdateProfileRequest): Promise<User> {
    return withLogging(SERVICE_NAME, "updateProfile", (async () => {
      let avatarUrl = data.avatarUrl;

      // 1. Upload new avatar if provided as File
      if (data.avatarFile) {
        // We need the user ID for the avatar path; fetch current user first
        const meRes = await apiClient.get("/auth/me");
        const userId = meRes.data?.id || meRes.data?.userId;
        avatarUrl = await ProfileService.uploadAvatar(userId, data.avatarFile);
      }

      // 2. Update profile via NestJS API
      const response = await apiClient.patch("/auth/profile", {
        name: data.name,
        nameAr: data.nameAr,
        ...(avatarUrl ? { avatar: avatarUrl } : {}),
      });

      const updated = response.data;

      // 3. Return updated user shape
      return {
        id: updated.id,
        email: updated.email || "",
        name: updated.name || data.name,
        nameAr: updated.nameAr || data.nameAr,
        avatar: updated.avatar || avatarUrl || "",
        role: "employee",
        companyId: "",
        companyName: "",
      } as User;
    })());
  },
};
