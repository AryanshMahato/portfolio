"use server";

import { profile } from "@/content";
import { type ContactState, handleContact } from "@/lib/contact-action";
import { defaultSender } from "@/lib/email";

/** The contact form's Server Action. Reachable by direct POST, so everything is checked again. */
export async function submitContact(
  _prev: ContactState,
  fd: FormData,
): Promise<ContactState> {
  return handleContact(fd, {
    send: defaultSender(),
    now: Date.now,
    to: process.env.CONTACT_TO_EMAIL || profile.email,
    from: process.env.CONTACT_FROM_EMAIL || "aryansh.dev <form@aryansh.dev>",
  });
}
