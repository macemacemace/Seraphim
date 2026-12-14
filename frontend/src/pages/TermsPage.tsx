import { Link } from "react-router";

export default function TermsPage() {
  return (
    <main className="info-page">
      <h1>Terms of use</h1>
      <p>Last updated: 14 December 2026</p>

      <h2>Who can use Seraphim</h2>
      <p>
        You must be at least 18 years old to create an account. One account per
        person, and the information you give must be true.
      </p>

      <h2>Seraphim is not part of the sale</h2>
      <p>
        Buyers and sellers deal with each other directly. Seraphim doesn't own,
        check or deliver the items, doesn't handle payments, and isn't
        responsible for what is agreed between users. Read the safety tips on
        the <Link to="/about">About</Link> page before you meet anyone.
      </p>

      <h2>What you can't post</h2>
      <ul>
        <li>Anything illegal, stolen or counterfeit.</li>
        <li>Weapons, drugs, alcohol, tobacco or medicine.</li>
        <li>Exam answers, or work that you would hand in as someone else's.</li>
        <li>Offensive, misleading or spam listings and messages.</li>
      </ul>

      <h2>Your content</h2>
      <p>
        You are responsible for your listings, photos and messages. Only upload
        photos that you took yourself or have the right to use. Seraphim may
        remove listings or accounts that break these rules.
      </p>

      <h2>The service</h2>
      <p>
        Seraphim is a student project, offered as it is, without guarantees. It
        may change, be unavailable for a while, or stop.
      </p>

      <h2>Changes</h2>
      <p>
        If these terms change, the date at the top changes too. Using Seraphim
        after a change means you accept the new terms.
      </p>
    </main>
  );
}
