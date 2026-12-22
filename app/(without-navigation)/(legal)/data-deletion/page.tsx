import type { Metadata } from "next";
import Link from "next/link";
import { DELETION_REQUEST_URL, PRIVACY_CONTACT_EMAIL } from "@/lib/legal-pages";

export const metadata: Metadata = {
  title: "Data Deletion Instructions | The Recipe Room",
  description: "Request deletion of your Recipe Room account or data associated with Facebook Login.",
};

export default function DataDeletionPage() {
  return (
    <>
      <h1>Data Deletion Instructions</h1>
      <p>Last updated: December 21, 2026</p>
      <p>
        You can request deletion of your Recipe Room account and personal data,
        including information received through Facebook or Google sign-in.
        You do not need to be signed in to send a request.
      </p>

      <h2>Request deletion</h2>
      <ol>
        <li>
          Email <a href={DELETION_REQUEST_URL}>{PRIVACY_CONTACT_EMAIL}</a> with
          the subject <strong>Recipe Room data deletion request</strong>.
        </li>
        <li>
          Include the email address associated with your Recipe Room account and
          tell us whether you want your entire account deleted or only data
          received from a sign-in provider removed.
        </li>
        <li>
          Where possible, send the request from the account’s registered email
          address. We may ask you to verify your identity before taking action.
          Never send your password, access token, or other account secrets.
        </li>
      </ol>
      <p>
        After verifying your request, we will confirm its scope, process the
        deletion, and notify you by email of the outcome. Some limited records
        may need to be retained for legal or security reasons or until backup
        retention periods end.
      </p>

      <h2>What an account deletion covers</h2>
      <p>
        A full account deletion request covers your account and sign-in data,
        recipes and associated photos, favorites, collections, saved shopping
        lists, private notes, cooking and viewing history, reviews, cookbook
        preferences, and saved Chef Milo conversations. A provider-only deletion
        request may affect your ability to sign in with that provider.
      </p>
      <p>
        Account deletion is permanent. Copies you previously shared or downloaded
        cannot be recalled.
      </p>

      <h2>Disconnecting Facebook</h2>
      <p>
        You can revoke The Recipe Room’s connection in Facebook under
        Settings &amp; privacy → Settings → Apps and Websites. Removing the
        connection prevents further authorization but does not automatically
        delete information already stored by The Recipe Room. Send the email
        request above to have that data removed.
      </p>

      <h2>Data stored on your device</h2>
      <p>
        You can clear The Recipe Room’s cookies and site data in your browser
        settings to remove locally stored information such as guest shopping
        lists and cooking progress. This does not delete server-side account data.
      </p>
      <p>
        For more information, read our <Link href="/privacy">Privacy Policy</Link>.
      </p>
    </>
  );
}
