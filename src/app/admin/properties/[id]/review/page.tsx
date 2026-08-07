import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { MapPin, ShieldCheck, ShieldX } from "lucide-react";
import { requirePermission } from "@/lib/authorization";
import { getPropertyForReview } from "@/services/admin/property.service";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { PropertyStatusBadge } from "@/components/admin/property-status-badge";
import { ReviewGallery } from "@/features/admin/components/review/review-gallery";
import { ReviewRoomCard } from "@/features/admin/components/review/review-room-card";
import { ReviewDecisionPanel } from "@/features/admin/components/review/review-decision-panel";
import { formatCurrency } from "@/utils/currency";
import { CANCELLATION_POLICIES } from "@/lib/cancellation-policy";

export const metadata: Metadata = { title: "Property review" };
export const dynamic = "force-dynamic";

interface ReviewPageProps {
  params: Promise<{ id: string }>;
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value ?? "—"}</dd>
    </div>
  );
}

export default async function PropertyReviewPage({ params }: ReviewPageProps) {
  // Reuses the existing APPROVE_PROPERTIES permission rather than adding new
  // granular permissions — it already gates every review action in this
  // codebase, and splitting "can view a review" from "can decide a review"
  // isn't a distinction the admin permission model makes anywhere else.
  await requirePermission("APPROVE_PROPERTIES");

  const { id } = await params;
  const property = await getPropertyForReview(id);
  if (!property) notFound();

  const roomsWithAvailability = property.rooms.filter((r) => r.availability.length > 0);
  const totalOpenSlots = property.rooms.reduce(
    (sum, r) => sum + r.availability.filter((a) => !a.isBlocked).length,
    0,
  );

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="min-w-0 flex-1 space-y-8">
        {/* HEADER */}
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold">{property.name}</h1>
            <PropertyStatusBadge status={property.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            PROPERTY REVIEW — submitted{" "}
            {property.submittedAt ? format(new Date(property.submittedAt), "MMM d, yyyy 'at' h:mm a") : "—"} · last
            updated {format(new Date(property.updatedAt), "MMM d, yyyy")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Owner:{" "}
            <Link href={`/admin/users?search=${encodeURIComponent(property.owner.email)}`} className="text-primary hover:underline">
              {property.owner.firstName} {property.owner.lastName}
            </Link>{" "}
            ({property.owner.email})
          </p>
          {property.reviewedBy ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Last reviewed by {property.reviewedBy.firstName} {property.reviewedBy.lastName}
              {property.reviewedAt ? ` on ${format(new Date(property.reviewedAt), "MMM d, yyyy")}` : ""}
            </p>
          ) : null}
          {property.rejectionReason ? (
            <div className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              <span className="font-medium">Previous reviewer note:</span> {property.rejectionReason}
            </div>
          ) : null}
        </div>

        <Separator />

        {/* PROPERTY OVERVIEW */}
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Property overview</h2>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <InfoRow label="Property type" value={property.propertyType} />
            <InfoRow label="Star rating" value={property.starRating ? `${property.starRating} stars` : "—"} />
            <InfoRow label="Status" value={<PropertyStatusBadge status={property.status} />} />
            <InfoRow label="Phone" value={property.phone} />
            <InfoRow label="Email" value={property.email} />
            <InfoRow label="Created" value={format(new Date(property.createdAt), "MMM d, yyyy")} />
          </dl>
          {property.description ? (
            <div className="mt-4">
              <p className="text-xs text-muted-foreground">Description</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{property.description}</p>
            </div>
          ) : null}
        </section>

        <Separator />

        {/* IMAGE GALLERY */}
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Photos</h2>
          <ReviewGallery images={property.images} />
        </section>

        <Separator />

        {/* LOCATION */}
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Location</h2>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <InfoRow label="Country" value={property.country.name} />
            <InfoRow label="City" value={property.city.name} />
            <InfoRow label="Address" value={property.address} />
            <InfoRow label="Latitude" value={property.latitude} />
            <InfoRow label="Longitude" value={property.longitude} />
          </dl>
          {property.latitude && property.longitude ? (
            <a
              href={`https://www.openstreetmap.org/?mlat=${property.latitude}&mlon=${property.longitude}#map=15/${property.latitude}/${property.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <MapPin className="h-4 w-4" />
              View on map
            </a>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">No coordinates submitted</p>
          )}
        </section>

        <Separator />

        {/* AMENITIES */}
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Amenities</h2>
          {property.amenities.length === 0 ? (
            <p className="text-sm text-muted-foreground">No amenities submitted</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {property.amenities.map((pa) => (
                <Badge key={pa.amenityId} variant="secondary">
                  {pa.amenity.name}
                </Badge>
              ))}
            </div>
          )}
        </section>

        <Separator />

        {/* ROOMS */}
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Rooms ({property.rooms.length})</h2>
          {property.rooms.length === 0 ? (
            <p className="text-sm text-muted-foreground">No rooms submitted</p>
          ) : (
            <div className="space-y-3">
              {property.rooms.map((room) => (
                <ReviewRoomCard
                  key={room.id}
                  room={{ ...room, pricePerNight: room.pricePerNight.toNumber() }}
                />
              ))}
            </div>
          )}
        </section>

        <Separator />

        {/* PRICING */}
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Pricing summary</h2>
          {property.rooms.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pricing submitted</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Room</th>
                    <th className="px-3 py-2">Base price / night</th>
                    <th className="px-3 py-2">Currency</th>
                    <th className="px-3 py-2">Free cancellation</th>
                    <th className="px-3 py-2">Pay at property</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {property.rooms.map((room) => (
                    <tr key={room.id}>
                      <td className="px-3 py-2">{room.name}</td>
                      <td className="px-3 py-2">{formatCurrency(room.pricePerNight.toNumber(), room.currency)}</td>
                      <td className="px-3 py-2">{room.currency}</td>
                      <td className="px-3 py-2">{room.freeCancellation ? "Yes" : "No"}</td>
                      <td className="px-3 py-2">{room.payAtProperty ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            No seasonal rate plans, discounts, or tax rules exist in this submission — the platform doesn&apos;t
            yet support that pricing model.
          </p>
        </section>

        <Separator />

        {/* AVAILABILITY */}
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Availability</h2>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <InfoRow label="Rooms with availability configured" value={`${roomsWithAvailability.length} of ${property.rooms.length}`} />
            <InfoRow label="Total open date-slots" value={totalOpenSlots} />
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">
            Per-room date detail is shown in each room card above.
          </p>
        </section>

        <Separator />

        {/* POLICIES */}
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Policies</h2>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <InfoRow label="Check-in" value={property.checkInTime} />
            <InfoRow label="Check-out" value={property.checkOutTime} />
          </dl>
          <div className="mt-4 space-y-3">
            <div>
              <p className="text-xs text-muted-foreground">Cancellation tier</p>
              <p className="mt-1 text-sm">{CANCELLATION_POLICIES[property.cancellationTier].label} — {CANCELLATION_POLICIES[property.cancellationTier].description}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Additional cancellation notes</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{property.cancellationPolicy || "Not specified"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Payment policy</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{property.paymentPolicy || "Not specified"}</p>
            </div>
          </div>
        </section>

        <Separator />

        {/* OWNER / VERIFICATION */}
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Owner &amp; verification</h2>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <InfoRow label="Name" value={`${property.owner.firstName} ${property.owner.lastName}`} />
            <InfoRow label="Email" value={property.owner.email} />
            <InfoRow label="Phone" value={property.owner.phone} />
            <InfoRow label="Business name" value={property.owner.businessName} />
            <InfoRow label="Country" value={property.owner.country?.name} />
            <InfoRow label="Registered" value={format(new Date(property.owner.createdAt), "MMM d, yyyy")} />
          </dl>
          <div className="mt-3 flex items-center gap-2 text-sm">
            {property.owner.emailVerified ? (
              <>
                <ShieldCheck className="h-4 w-4 text-green-600" />
                <span>Email verified</span>
              </>
            ) : (
              <>
                <ShieldX className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Email not verified</span>
              </>
            )}
          </div>
        </section>
      </div>

      {/* DECISION PANEL */}
      <div className="lg:sticky lg:top-6 lg:h-fit lg:w-80 lg:shrink-0">
        <ReviewDecisionPanel propertyId={property.id} status={property.status} />
      </div>
    </div>
  );
}
