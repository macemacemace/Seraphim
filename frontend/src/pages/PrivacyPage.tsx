import { Link } from "react-router";

export default function PrivacyPage() {
  return (
    <main className="info-page">
      <h1>Privacy policy</h1>
      <p>Last updated: 14 December 2026</p>

      <h2>What Seraphim stores</h2>
      <ul>
        <li>
          <strong>Your account:</strong> name, email and password. The password
          is stored only as a secure hash, never as plain text.
        </li>
        <li>
          <strong>Your listings:</strong> title, description, price, photos, and
          the location where you posted, rounded to about 1 km so your exact
          address is never stored.
        </li>
        <li>
          <strong>Your messages:</strong> stored so both people in a chat can
          read them later, together with when each person last read the chat.
        </li>
      </ul>

      <h2>Your location</h2>
      <p>
        Your browser asks before sharing your location. It is used to show
        listings near you and to show your new listings to people nearby. The location
        used for the feed is not saved. If you say no, Seraphim still works and
        shows all listings.
      </p>

      <h2>What Seraphim doesn't do</h2>
      <ul>
        <li>No ads, no tracking and no analytics.</li>
        <li>Your data is never sold or shared for marketing.</li>
        <li>Your email is not shown to other users.</li>
      </ul>

      <h2>Storage on your device</h2>
      <p>
        Seraphim keeps your login in your browser's local storage, so you stay
        logged in. It is removed when you log out. No cookies are used.
      </p>

      <h2>Services that hold the data</h2>
      <ul>
        <li>Render: runs the Seraphim server.</li>
        <li>Neon: the database, hosted in the EU (Frankfurt).</li>
        <li>Cloudinary: stores the listing photos.</li>
      </ul>

      <h2>Your rights</h2>
      <p>
        You can delete your account at any time at the bottom of your{" "}
        <Link to="/me">profile page</Link>. This removes your listings, photos
        and messages, including your chats for the other person. To see or
        correct your data, use the contact on the{" "}
        <Link to="/about">About</Link> page.
      </p>
    </main>
  );
}
