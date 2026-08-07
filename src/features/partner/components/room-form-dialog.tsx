"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { createMyRoom, updateMyRoom } from "@/actions/partner/property.actions";
import { roomSchema, type RoomInput } from "@/features/admin/schemas";

interface RoomFormDialogProps {
  propertyId: string;
  roomId?: string;
  defaultValues?: Partial<RoomInput>;
  trigger: React.ReactNode;
}

const EMPTY_DEFAULTS: RoomInput = {
  name: "",
  description: "",
  maxGuests: 2,
  beds: 1,
  bathroomCount: 1,
  size: undefined,
  pricePerNight: 0,
  currency: "USD",
  quantity: 1,
  freeCancellation: true,
  payAtProperty: false,
};

export function RoomFormDialog({ propertyId, roomId, defaultValues, trigger }: RoomFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RoomInput>({
    resolver: zodResolver(roomSchema),
    defaultValues: { ...EMPTY_DEFAULTS, ...defaultValues },
  });

  async function onSubmit(values: RoomInput) {
    setSubmitting(true);
    const result = roomId
      ? await updateMyRoom(roomId, propertyId, values)
      : await createMyRoom(propertyId, values);
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(roomId ? "Room updated" : "Room added");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{roomId ? "Edit room" : "Add room"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="room-name">Name</Label>
            <Input id="room-name" {...register("name")} placeholder="Deluxe King Room" />
            {errors.name ? <p className="text-sm text-destructive">{errors.name.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="room-description">Description</Label>
            <Textarea id="room-description" rows={3} {...register("description")} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="maxGuests">Max guests</Label>
              <Input id="maxGuests" type="number" min={1} {...register("maxGuests", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="beds">Beds</Label>
              <Input id="beds" type="number" min={1} {...register("beds", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bathroomCount">Bathrooms</Label>
              <Input
                id="bathroomCount"
                type="number"
                min={1}
                {...register("bathroomCount", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="size">Size (m²)</Label>
              <Input id="size" type="number" min={0} {...register("size", { setValueAs: (v) => (v === "" ? undefined : Number(v)) })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="pricePerNight">Price / night</Label>
              <Input
                id="pricePerNight"
                type="number"
                step="0.01"
                min={0}
                {...register("pricePerNight", { valueAsNumber: true })}
              />
              {errors.pricePerNight ? (
                <p className="text-sm text-destructive">{errors.pricePerNight.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quantity">Units available</Label>
              <Input id="quantity" type="number" min={1} {...register("quantity", { valueAsNumber: true })} />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="freeCancellation">Free cancellation</Label>
            <Controller
              control={control}
              name="freeCancellation"
              render={({ field }) => (
                <Switch id="freeCancellation" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="payAtProperty">Pay at property</Label>
            <Controller
              control={control}
              name="payAtProperty"
              render={({ field }) => (
                <Switch id="payAtProperty" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <DialogFooter>
            <Button type="submit" className="gap-2" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Saving…" : roomId ? "Save changes" : "Add room"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
