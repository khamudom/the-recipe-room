import type { Metadata } from "next";
import Link from "next/link";
import { PRIVACY_CONTACT_EMAIL } from "@/lib/legal-pages";

export const metadata: Metadata = {
  title: "Terms of Service | The Recipe Room",
  description: "Read the terms for using The Recipe Room and its cooking assistant.",
};

export default function TermsPage() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p>Last updated: December 21, 2026</p>
      <p>
        These terms govern your use of The Recipe Room, a website for managing
        recipes, planning meals, and accessing cooking assistance. By using the
        service, you agree to these terms.
      </p>

      <h2>Your account</h2>
      <p>
        Provide accurate information when creating an account and keep your
        account credentials secure. You are responsible for activity under your
        account. Contact us if you believe someone has accessed it without
        permission.
      </p>

      <h2>Your recipes and content</h2>
      <p>
        You retain any rights you have in the content you submit. You allow us
        to store, display, and process that content as needed to provide the
        features you choose. If you choose to share content, its recipients may
        keep copies outside the service.
      </p>
      <p>
        Only upload or share content you have permission to use. Respect the
        rights of recipe authors, photographers, and other creators when
        importing content from websites, books, or social media.
      </p>

      <h2>Acceptable use</h2>
      <p>
        Do not use the service to access another person’s account or private
        data, distribute malicious or unlawful content, interfere with the
        website, or circumvent security measures or usage limits. We may restrict
        access to protect users or the service from misuse.
      </p>

      <h2>Cooking information and AI assistance</h2>
      <p>
        Recipes, nutrition information, imported content, and Chef Milo responses
        are provided for general cooking assistance. AI-generated information may
        be incomplete or incorrect. Check ingredients, allergens, cooking
        instructions, food safety, and quantities before following a recipe.
        The service is not a substitute for professional medical or nutrition
        advice.
      </p>

      <h2>Availability</h2>
      <p>
        We may update features or temporarily interrupt the service for
        maintenance. To the extent permitted by applicable law, the service is
        provided as available, without a guarantee of uninterrupted access or
        error-free results. Nothing in these terms limits rights that cannot
        lawfully be limited.
      </p>

      <h2>Privacy and account deletion</h2>
      <p>
        Our <Link href="/privacy">Privacy Policy</Link> explains how we handle
        personal information. You can stop using the service at any time or
        follow our <Link href="/data-deletion">Data Deletion Instructions</Link>{" "}
        to request account or data deletion.
      </p>

      <h2>Contact and changes</h2>
      <p>
        Questions about these terms may be sent to{" "}
        <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>{PRIVACY_CONTACT_EMAIL}</a>.
        Changes will be reflected in the updated date on this page.
      </p>
    </>
  );
}
