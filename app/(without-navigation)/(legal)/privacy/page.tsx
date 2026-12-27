import type { Metadata } from "next";
import Link from "next/link";
import { PRIVACY_CONTACT_EMAIL } from "@/lib/legal-pages";

export const metadata: Metadata = {
  title: "Privacy Policy | The Recipe Room",
  description: "Learn what information The Recipe Room collects, how it is used, and how to manage or delete your data.",
};

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p>Last updated: December 21, 2026</p>
      <p>
        The Recipe Room is a personal cookbook and cooking assistant. This
        policy describes the information we handle when you browse the website,
        create an account, save recipes, or use Chef Milo.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li>
          <strong>Account information:</strong> your email address, name, profile
          details you provide, account identifiers, and sign-in information.
          Supabase manages authentication. If you sign in with Google or Facebook,
          we receive basic identity information made available by that provider,
          such as your name, email, profile picture, and provider account ID.
        </li>
        <li>
          <strong>Cookbook information:</strong> recipes, uploaded photos, source
          links, favorites, collections, shopping lists, cooking history, notes,
          reviews, and other preferences you save.
        </li>
        <li>
          <strong>AI features:</strong> questions and conversation history you
          send to Chef Milo, photos and text you submit for recipe extraction,
          and recipe website or Instagram links and screenshots you choose to
          import.
        </li>
        <li>
          <strong>Technical information:</strong> our hosting and authentication
          services may record information such as IP addresses, device and
          browser details, request logs, and sign-in activity.
        </li>
      </ul>

      <h2>How we use information</h2>
      <p>
        We use this information to authenticate you, maintain your personal
        cookbook, provide cooking and recipe import features, troubleshoot
        problems, protect the service, and respond to your requests. We use
        Facebook and Google login for account access, not to publish to your
        social media accounts or read your friends list.
      </p>

      <h2>Service providers</h2>
      <ul>
        <li>Supabase provides authentication, database, and image storage.</li>
        <li>Vercel hosts the website and its server functions.</li>
        <li>
          OpenAI processes the messages, recipe images, or text submitted to AI
          features to generate responses or extract recipe information.
        </li>
        <li>
          Google and Meta process authentication when you select their respective
          sign-in options. They handle their own sign-in and account security.
        </li>
      </ul>
      <p>
        When you import a recipe from a website, our service may request the
        supplied page. These third-party services operate under their own data
        handling practices. We may also disclose information when required by
        law or necessary to address security or misuse.
      </p>

      <h2>Private and shared content</h2>
      <p>
        Your personal cookbook records are account-scoped. Public recipes and
        reviews you choose to share on public recipes can be visible to others.
        Recipe cover images are stored using public image URLs; someone with a
        direct image link may be able to access the image even if its recipe is
        private. Avoid uploading sensitive personal images or information.
      </p>
      <p>
        Copies of recipes you share or download are outside our control once
        they leave the service.
      </p>

      <h2>Cookies and browser storage</h2>
      <p>
        We use cookies and browser storage to maintain sign-in, save local
        shopping lists and cooking progress, and support the installable web
        app. You can manage or clear these through your browser settings.
        Clearing site data may remove locally saved information and sign you out.
      </p>

      <h2>Retention and your choices</h2>
      <p>
        We retain account and cookbook information while needed to provide the
        service. Some records may remain for security, backup, legal, or other
        necessary retention purposes. You can edit your profile and remove
        individual recipes and other saved records where those controls are
        available. To request access, correction, or deletion of personal
        information, contact us using the address below.
      </p>
      <p>
        See our <Link href="/data-deletion">Data Deletion Instructions</Link> for
        how to request deletion of your account or Facebook-related data.
      </p>

      <h2>Contact and changes</h2>
      <p>
        For privacy questions or requests, email{" "}
        <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>{PRIVACY_CONTACT_EMAIL}</a>.
        We may update this notice as the service changes and will update the date
        at the top of this page.
      </p>
    </>
  );
}
