export const CONTACT_MESSAGE_MAX_LENGTH = 2000;

export function appendPlateInquiry(message: string, plate: string) {
  if (!plate || message.includes(plate)) return { message, status: "unchanged" as const };
  const separator = !message || message.endsWith("\n\n") ? "" : message.endsWith("\n") ? "\n" : "\n\n";
  const next = message + separator + plate;
  return next.length > CONTACT_MESSAGE_MAX_LENGTH
    ? { message, status: "full" as const }
    : { message: next, status: "added" as const };
}
