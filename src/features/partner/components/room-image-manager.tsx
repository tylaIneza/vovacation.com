"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { uploadMyRoomImage, deleteMyRoomImage } from "@/actions/partner/property.actions";

interface RoomImage {
  id: string;
  url: string;
  altText: string | null;
}

export function RoomImageManager({
  propertyId,
  roomId,
  images,
}: {
  propertyId: string;
  roomId: string;
  images: RoomImage[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    let failures = 0;
    // Uploaded one at a time (not Promise.all) so each upload's order index
    // is computed after the previous one has landed in the DB.
    for (let i = 0; i < files.length; i++) {
      setProgress({ done: i, total: files.length });
      const formData = new FormData();
      formData.set("file", files[i]);
      const result = await uploadMyRoomImage(roomId, propertyId, formData);
      if (!result.success) {
        failures++;
        toast.error(`${files[i].name}: ${result.error}`);
      }
    }
    setProgress(null);
    event.target.value = "";

    if (failures < files.length) router.refresh();
  }

  async function handleDelete(imageId: string) {
    const result = await deleteMyRoomImage(imageId, propertyId);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {images.map((image) => (
        <div key={image.id} className="group relative h-14 w-14 overflow-hidden rounded-md bg-muted">
          <Image src={image.url} alt={image.altText ?? ""} fill sizes="56px" className="object-cover" />
          <button
            type="button"
            onClick={() => handleDelete(image.id)}
            aria-label="Delete image"
            className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition-opacity group-hover:bg-black/40 group-hover:opacity-100 group-focus-within:bg-black/40 group-focus-within:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={progress !== null}
        className="flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-md border border-dashed border-border text-[10px] text-muted-foreground hover:bg-muted"
      >
        <Upload className="h-3.5 w-3.5" />
        {progress ? `${progress.done + 1}/${progress.total}` : "Add"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
