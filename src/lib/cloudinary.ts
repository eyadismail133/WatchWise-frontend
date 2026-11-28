import { trpc } from "../providers/trpcClient";

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

/** Client-side checks before spending an upload; the server and Cloudinary enforce the real limits. */
export function validateAvatarFile(file: File): string | null {
  if (!file.type.startsWith("image/")) return "Choose an image file (JPG, PNG, WebP or GIF).";
  if (file.size > MAX_AVATAR_BYTES) return "That image is larger than 5 MB.";
  return null;
}

export interface SignedUpload {
  uploadUrl: string;
  apiKey: string;
  signature: string;
  params: Record<string, string | number>;
}

/** Uploads straight to Cloudinary using parameters the WatchWise API signed for this user. */
export async function uploadSignedImage(file: File, signed: SignedUpload): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signed.apiKey);
  formData.append("signature", signed.signature);
  for (const [key, value] of Object.entries(signed.params)) formData.append(key, String(value));

  const response = await fetch(signed.uploadUrl, { method: "POST", body: formData });
  const data = (await response.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!response.ok || !data.secure_url) {
    throw new Error(data.error?.message || "Image upload failed");
  }
  return data.secure_url;
}

/**
 * Signs, uploads and saves a new profile picture for the signed-in user.
 * Cloudinary keeps one image per user, so a cache-busting version is part of the returned URL.
 */
export function useAvatarUpload() {
  const utils = trpc.useUtils();
  const sign = trpc.user.avatarUploadParams.useMutation();
  const save = trpc.user.updateProfile.useMutation({
    onSuccess: () => {
      void utils.user.getMyProfile.invalidate();
      void utils.user.getProfile.invalidate();
    },
  });

  const upload = async (file: File) => {
    const problem = validateAvatarFile(file);
    if (problem) throw new Error(problem);
    const signed = await sign.mutateAsync();
    const url = await uploadSignedImage(file, signed);
    await save.mutateAsync({ image: url });
    return url;
  };

  const remove = () => save.mutateAsync({ image: null });

  return { upload, remove, isPending: sign.isPending || save.isPending };
}
