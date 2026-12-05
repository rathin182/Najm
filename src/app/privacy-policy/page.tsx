import Link from "next/link";

export default function PrivacyPolicyPage() {
  return (
    <main className="px-4 pb-20 pt-28 md:px-6 md:pt-32">
      <article className="mx-auto max-w-3xl rounded-[1.75rem] bg-cream p-7 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Najm Estates
        </p>
        <h1 className="mt-3 text-3xl font-medium">Privacy information</h1>
        <p className="mt-6 leading-relaxed text-muted-foreground">
          When you submit a contact enquiry, Najm Estates receives your name and mobile number,
          along with any email address, interest, preferred contact method, and additional
          requirements you choose to provide. We use these details to respond to and follow up on
          your enquiry. Your enquiry is sent to the company contact email configured for this site.
        </p>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          Do not include sensitive personal or financial information in the enquiry form. For
          questions about information you have submitted, contact Najm Estates using the details on
          the Contact page.
        </p>
        <Link
          href="/contact"
          className="mt-7 inline-flex rounded-full bg-ink px-5 py-3 text-sm text-ink-foreground"
        >
          Return to Contact
        </Link>
      </article>
    </main>
  );
}
