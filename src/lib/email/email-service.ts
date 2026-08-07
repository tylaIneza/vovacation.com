import { sendEmail } from "@/lib/email/send";
import { bookingConfirmationEmail, type BookingConfirmationProps } from "@/lib/email/templates/booking-confirmation";
import { bookingCancellationEmail, type BookingCancellationProps } from "@/lib/email/templates/booking-cancellation";
import { passwordResetEmail } from "@/lib/email/templates/password-reset";
import { emailVerificationEmail } from "@/lib/email/templates/email-verification";
import { partnerApprovalEmail, type PartnerApprovalProps } from "@/lib/email/templates/partner-approval";
import { adminNotificationEmail, type AdminNotificationProps } from "@/lib/email/templates/admin-notification";
import { bookingReminderEmail, type BookingReminderProps } from "@/lib/email/templates/booking-reminder";
import { reviewReminderEmail, type ReviewReminderProps } from "@/lib/email/templates/review-reminder";
import { giftCardDeliveryEmail, type GiftCardDeliveryProps } from "@/lib/email/templates/gift-card-delivery";
import { referralRewardEmail, type ReferralRewardProps } from "@/lib/email/templates/referral-reward";

/**
 * The one place the rest of the app talks to for outbound email. Every
 * function here: builds the right template (HTML + plain text), then hands
 * it to sendEmail() (provider send with queued retry on failure — see
 * send.ts/queue.ts). Swapping providers or changing retry behavior never
 * touches any of these call sites.
 */
export const EmailService = {
  async sendBookingConfirmation(to: string, props: BookingConfirmationProps) {
    const { subject, html, text } = bookingConfirmationEmail(props);
    await sendEmail({ to, subject, html, text });
  },

  async sendBookingCancellation(to: string, props: BookingCancellationProps) {
    const { subject, html, text } = bookingCancellationEmail(props);
    await sendEmail({ to, subject, html, text });
  },

  async sendPasswordReset(to: string, resetUrl: string) {
    const { subject, html, text } = passwordResetEmail({ resetUrl });
    await sendEmail({ to, subject, html, text });
  },

  async sendEmailVerification(to: string, verifyUrl: string) {
    const { subject, html, text } = emailVerificationEmail({ verifyUrl });
    await sendEmail({ to, subject, html, text });
  },

  async sendPartnerApproval(to: string, props: PartnerApprovalProps) {
    const { subject, html, text } = partnerApprovalEmail(props);
    await sendEmail({ to, subject, html, text });
  },

  async sendAdminNotification(to: string, props: AdminNotificationProps) {
    const { subject, html, text } = adminNotificationEmail(props);
    await sendEmail({ to, subject, html, text });
  },

  async sendBookingReminder(to: string, props: BookingReminderProps) {
    const { subject, html, text } = bookingReminderEmail(props);
    await sendEmail({ to, subject, html, text });
  },

  async sendReviewReminder(to: string, props: ReviewReminderProps) {
    const { subject, html, text } = reviewReminderEmail(props);
    await sendEmail({ to, subject, html, text });
  },

  async sendGiftCardDelivery(to: string, props: GiftCardDeliveryProps) {
    const { subject, html, text } = giftCardDeliveryEmail(props);
    await sendEmail({ to, subject, html, text });
  },

  async sendReferralReward(to: string, props: ReferralRewardProps) {
    const { subject, html, text } = referralRewardEmail(props);
    await sendEmail({ to, subject, html, text });
  },
};
